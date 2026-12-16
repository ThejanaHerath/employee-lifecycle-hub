-- Seed: 3 active pre-configured department managers (Engineering, QA, Product)
-- Run idempotently after migrations so the Manager picker in Register New Hire
-- lists only active department managers (is_manager = true) and never regular hires.

insert into public.employees
  (employee_code, full_name, work_email, job_role, department_team, employment_status, start_date, sequence_version, is_manager)
values
  ('MGR-001', 'Roshan Jayawardena', 'manager@surge-demo.test', 'Engineering Manager', 'Engineering', 'ACTIVE', '2025-01-15', 1, true),
  ('MGR-002', 'Nimali Perera', 'qa.manager@surge-demo.test', 'QA Manager', 'QA', 'ACTIVE', '2025-02-01', 1, true),
  ('MGR-003', 'Kasun Wijesinghe', 'product.manager@surge-demo.test', 'Product Department Manager', 'Product', 'ACTIVE', '2025-03-01', 1, true)
on conflict (employee_code) do update
set full_name = excluded.full_name,
    work_email = excluded.work_email,
    job_role = excluded.job_role,
    department_team = excluded.department_team,
    employment_status = excluded.employment_status,
    is_manager = true,
    updated_at = now();

update public.user_profiles
set employee_id = (
      select id from public.employees where employee_code = 'MGR-001' limit 1
    ),
    updated_at = now()
where lower(email) = 'manager@surge-demo.test'
  and employee_id is null;
