-- Migration: init_lifecycle_hub_schema
-- Target: Supabase PostgreSQL 17 (employee-lifecycle-hub / ivxnivbhtqzfuzketlku)

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- 1. User Profiles (maps Supabase Auth users to our 6 RBAC roles)
create table public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('HR', 'IT_ADMIN', 'AUDITOR', 'MANAGER', 'EMPLOYEE', 'PAYROLL_ADMIN')),
  employee_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Canonical Employee Records (Single Source of Truth)
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  employee_code text not null unique,
  full_name text not null,
  work_email text not null unique,
  github_username text,
  jira_account_id text,
  job_role text not null,
  department_team text not null,
  manager_id uuid references public.employees(id) on delete set null,
  employment_status text not null default 'ACTIVE' check (employment_status in ('ACTIVE', 'ON_LEAVE', 'EXITED')),
  start_date date not null,
  leave_start_date date,
  exit_date date,
  sequence_version integer not null default 1 check (sequence_version >= 1),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles
  add constraint user_profiles_employee_id_fkey
  foreign key (employee_id) references public.employees(id) on delete set null;

create index user_profiles_employee_id_idx on public.user_profiles (employee_id);
create index employees_manager_id_idx on public.employees (manager_id);
create index employees_created_by_idx on public.employees (created_by);
create index employees_status_idx on public.employees (employment_status);

-- 3. Lifecycle Events (Transactional Outbox & Versioned Event Log)
create table public.lifecycle_events (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete restrict,
  event_type text not null check (
    event_type in (
      'employee.hired',
      'employee.role_changed',
      'employee.manager_changed',
      'employee.team_moved',
      'employee.leave_started',
      'employee.exited',
      'platform.inbound_observation'
    )
  ),
  schema_version text not null default '1.0',
  sequence_version integer not null check (sequence_version >= 1),
  idempotency_key text not null unique,
  actor_user_id uuid references auth.users(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create index lifecycle_events_employee_id_idx on public.lifecycle_events (employee_id);
create index lifecycle_events_actor_user_id_idx on public.lifecycle_events (actor_user_id);
create index lifecycle_events_occurred_at_idx on public.lifecycle_events (occurred_at desc);
create unique index lifecycle_events_emp_seq_uidx
  on public.lifecycle_events (employee_id, sequence_version)
  where event_type like 'employee.%';

-- 4. Platform Connectors Registry (Real & Mock)
create table public.connectors (
  id text primary key,
  display_name text not null,
  connector_kind text not null check (connector_kind in ('REAL', 'MOCK')),
  status text not null default 'ENABLED' check (status in ('ENABLED', 'PAUSED', 'DISABLED')),
  subscribed_events text[] not null default '{}',
  self_service_password_url text,
  simulate_fault_mode text default null check (simulate_fault_mode in ('HTTP_503', 'TIMEOUT') or simulate_fault_mode is null),
  config_summary jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 5. Role & Team Access Mapping Rules
create table public.access_mapping_rules (
  id uuid primary key default gen_random_uuid(),
  subject_type text not null check (subject_type in ('ROLE', 'TEAM')),
  subject_value text not null,
  connector_id text not null references public.connectors(id) on delete cascade,
  target_grant text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject_type, subject_value, connector_id, target_grant)
);

create index access_mapping_rules_connector_id_idx on public.access_mapping_rules (connector_id);
create index access_mapping_rules_lookup_idx on public.access_mapping_rules (subject_type, subject_value) where is_active = true;

-- 6. Per-Connector Event Deliveries (Outbox Queue, Idempotency & Retry Tracker)
create table public.event_deliveries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.lifecycle_events(id) on delete cascade,
  connector_id text not null references public.connectors(id) on delete restrict,
  employee_id uuid not null references public.employees(id) on delete cascade,
  operation_action text not null check (operation_action in ('PROVISION', 'RECONCILE', 'REVOKE', 'SYNC_PROFILE', 'OBSERVE')),
  delivery_status text not null default 'PENDING' check (
    delivery_status in ('PENDING', 'PROCESSING', 'PAUSED', 'RETRY_SCHEDULED', 'SUCCEEDED', 'SUPERSEDED', 'FAILED')
  ),
  attempt_count integer not null default 0,
  max_attempts integer not null default 3,
  next_attempt_at timestamptz not null default now(),
  http_status integer,
  sanitized_error text,
  response_summary jsonb not null default '{}'::jsonb,
  is_replay boolean not null default false,
  last_attempted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index event_deliveries_event_id_idx on public.event_deliveries (event_id);
create index event_deliveries_connector_id_idx on public.event_deliveries (connector_id);
create index event_deliveries_employee_id_idx on public.event_deliveries (employee_id);
create unique index event_deliveries_idempotent_uidx
  on public.event_deliveries (connector_id, event_id)
  where is_replay = false;
create index event_deliveries_pending_queue_idx
  on public.event_deliveries (next_attempt_at, created_at)
  where delivery_status in ('PENDING', 'RETRY_SCHEDULED');

-- 7. Managed Access Grants & Drift Observations
create table public.access_grants (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  connector_id text not null references public.connectors(id) on delete restrict,
  external_account_ref text,
  grant_name text not null,
  grant_status text not null check (grant_status in ('PENDING_INVITE', 'ACTIVE', 'REVOKED')),
  has_drift boolean not null default false,
  observed_state text,
  source_event_id uuid references public.lifecycle_events(id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (employee_id, connector_id, grant_name)
);

create index access_grants_employee_id_idx on public.access_grants (employee_id);
create index access_grants_connector_id_idx on public.access_grants (connector_id);
create index access_grants_source_event_id_idx on public.access_grants (source_event_id);

-- 8. Mock Payroll Sandbox Profiles
create table public.mock_payroll_profiles (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null unique references public.employees(id) on delete cascade,
  synthetic_employee_ref text not null unique,
  payroll_status text not null check (payroll_status in ('ACTIVE', 'EXITED')),
  effective_hire_date date not null,
  effective_exit_date date,
  last_event_id uuid references public.lifecycle_events(id) on delete set null,
  synced_at timestamptz not null default now()
);

create index mock_payroll_profiles_last_event_id_idx on public.mock_payroll_profiles (last_event_id);

-- 9. Immutable Security & Compliance Audit Trail
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_label text not null,
  employee_id uuid references public.employees(id) on delete set null,
  event_id uuid references public.lifecycle_events(id) on delete set null,
  connector_id text references public.connectors(id) on delete set null,
  action text not null,
  outcome text not null,
  details jsonb not null default '{}'::jsonb
);

create index audit_logs_actor_user_id_idx on public.audit_logs (actor_user_id);
create index audit_logs_employee_id_idx on public.audit_logs (employee_id, occurred_at desc);
create index audit_logs_event_id_idx on public.audit_logs (event_id);
create index audit_logs_connector_id_idx on public.audit_logs (connector_id);

create or replace function private.prevent_audit_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_logs is append-only and immutable';
end;
$$;

revoke all on function private.prevent_audit_log_mutation() from public, anon, authenticated;

create trigger audit_logs_immutable_trg
before update or delete on public.audit_logs
for each row execute function private.prevent_audit_log_mutation();

create or replace function private.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select up.role
  from public.user_profiles up
  where up.user_id = (select auth.uid())
$$;

revoke all on function private.get_my_role() from public, anon;
grant execute on function private.get_my_role() to authenticated, service_role;

create or replace function private.get_my_employee_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select up.employee_id
  from public.user_profiles up
  where up.user_id = (select auth.uid())
$$;

revoke all on function private.get_my_employee_id() from public, anon;
grant execute on function private.get_my_employee_id() to authenticated, service_role;

alter table public.user_profiles enable row level security;
alter table public.employees enable row level security;
alter table public.lifecycle_events enable row level security;
alter table public.connectors enable row level security;
alter table public.access_mapping_rules enable row level security;
alter table public.event_deliveries enable row level security;
alter table public.access_grants enable row level security;
alter table public.mock_payroll_profiles enable row level security;
alter table public.audit_logs enable row level security;

create policy user_profiles_select_self_or_admin on public.user_profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.get_my_role()) in ('HR', 'IT_ADMIN', 'AUDITOR'));

create policy employees_select_scoped on public.employees
  for select to authenticated
  using (
    (select private.get_my_role()) in ('HR', 'IT_ADMIN', 'AUDITOR')
    or id = (select private.get_my_employee_id())
    or manager_id = (select private.get_my_employee_id())
  );

create policy lifecycle_events_select_admin_hr_audit on public.lifecycle_events
  for select to authenticated
  using ((select private.get_my_role()) in ('HR', 'IT_ADMIN', 'AUDITOR'));

create policy connectors_select_authenticated on public.connectors
  for select to authenticated
  using ((select private.get_my_role()) in ('IT_ADMIN', 'HR', 'AUDITOR', 'EMPLOYEE', 'MANAGER'));

create policy access_mapping_rules_select_it_audit on public.access_mapping_rules
  for select to authenticated
  using ((select private.get_my_role()) in ('IT_ADMIN', 'AUDITOR'));

create policy event_deliveries_select_scoped on public.event_deliveries
  for select to authenticated
  using (
    (select private.get_my_role()) in ('IT_ADMIN', 'HR', 'AUDITOR')
    or ((select private.get_my_role()) = 'PAYROLL_ADMIN' and connector_id = 'mock_payroll')
  );

create policy access_grants_select_scoped on public.access_grants
  for select to authenticated
  using (
    (select private.get_my_role()) in ('IT_ADMIN', 'HR', 'AUDITOR')
    or employee_id = (select private.get_my_employee_id())
    or exists (
      select 1 from public.employees e
      where e.id = public.access_grants.employee_id
        and e.manager_id = (select private.get_my_employee_id())
    )
  );

create policy mock_payroll_profiles_select_payroll_only on public.mock_payroll_profiles
  for select to authenticated
  using ((select private.get_my_role()) in ('PAYROLL_ADMIN', 'AUDITOR'));

create policy audit_logs_select_auditor_it on public.audit_logs
  for select to authenticated
  using ((select private.get_my_role()) in ('AUDITOR', 'IT_ADMIN'));

insert into public.connectors (id, display_name, connector_kind, status, subscribed_events, self_service_password_url, config_summary)
values
  ('github_org', 'GitHub Organization (Real)', 'REAL', 'ENABLED',
    array['employee.hired', 'employee.role_changed', 'employee.team_moved', 'employee.exited'],
    'https://github.com/settings/security',
    '{"provider": "github", "sprint": 1}'::jsonb),
  ('mock_workspace', 'Mock Workspace (Email & Channels)', 'MOCK', 'ENABLED',
    array['employee.hired', 'employee.role_changed', 'employee.team_moved', 'employee.exited'],
    '/mock-sso/account-help',
    '{"provider": "mock_workspace", "sprint": 1}'::jsonb),
  ('jira_cloud', 'Jira Cloud Groups (Real)', 'REAL', 'DISABLED',
    array['employee.hired', 'employee.role_changed', 'employee.team_moved', 'employee.exited'],
    'https://id.atlassian.com/manage-profile/security',
    '{"provider": "atlassian_jira", "sprint": 2}'::jsonb),
  ('mock_payroll', 'Mock Payroll Sandbox', 'MOCK', 'DISABLED',
    array['employee.hired', 'employee.exited'],
    null,
    '{"provider": "mock_payroll", "sprint": 2}'::jsonb);

insert into public.access_mapping_rules (subject_type, subject_value, connector_id, target_grant)
values
  ('ROLE', 'Software Engineer', 'github_org', 'engineering'),
  ('ROLE', 'Software Engineer', 'mock_workspace', 'workspace:engineering'),
  ('ROLE', 'QA Engineer', 'github_org', 'qa'),
  ('ROLE', 'QA Engineer', 'mock_workspace', 'workspace:qa'),
  ('ROLE', 'Product Manager', 'github_org', 'product'),
  ('ROLE', 'Product Manager', 'mock_workspace', 'workspace:product');
