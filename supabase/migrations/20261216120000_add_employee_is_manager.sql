-- Migration: add_employee_is_manager
-- Adds explicit department-manager flag on public.employees so only active
-- designated managers appear in the Register New Hire manager picker and
-- are accepted as manager_id server-side.

alter table public.employees
  add column if not exists is_manager boolean not null default false;

create index if not exists employees_active_managers_idx
  on public.employees (lower(full_name), id)
  where is_manager = true and employment_status <> 'EXITED';
