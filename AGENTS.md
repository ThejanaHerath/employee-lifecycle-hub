# AGENTS.md — Event-Driven Employee Lifecycle Hub

This file provides authoritative project context for OpenAI Codex and other AI coding agents working in this repository.

## 1. Project Mission & Scope
- **Project:** Event-Driven Employee Lifecycle Hub (Surge Global Scenario 04 · University of Staffordshire `COMP50074`).
- **Core Rule:** `public.employees` is the Single Source of Truth. Every HR lifecycle transition atomically writes an employee update and a versioned event into `public.lifecycle_events` (Transactional Outbox), which background connectors consume to grant, reconcile, or revoke access across real and mock platforms.
- **Full User Stories & Acceptance Criteria:** Always consult `docs/PROJECT_SPEC_AND_BACKLOG.md` before implementing any story (`US-01` to `US-47`) so every acceptance criterion and QA test case (`TC-*`) is satisfied.

## 1.5 Multi-Role & Multi-Agent Progress Sync Protocol (`team/`)
Each of the 4 group roles maintains an isolated Markdown workspace under `team/` to prevent merge conflicts and keep every human teammate and AI agent synchronized:
- **Before starting ANY task, read:**
  1. `team/PROJECT_STATUS.md` — Live end-to-end story pipeline (`BA Spec -> Dev Build -> QA Test -> PO Sign-Off`) and infrastructure state.
  2. `team/ba/DATA_AND_RULE_CONTRACTS.md` — Frozen employee fields, `v1.0` event JSON envelope, role-to-grant mappings, and field-ownership rules (**Pasindu — BA**).
  3. `team/developer/PROGRESS.md` & `team/developer/ARCHITECTURE_DECISIONS.md` — Completed dev tasks, API readiness for QA, and ADRs (**Thejana — Developer**).
  4. `team/qa/BUGS_AND_DEFECTS.md` & `team/qa/PROGRESS.md` — Open QA defects (`OPEN` bugs to fix) and test case matrix (**Sathushka — QA**).
  5. `team/scrum-master/PROGRESS.md` & `team/scrum-master/STANDUPS_AND_MINUTES.md` — Sprint deadlines, active risks, and standup blockers (**Janith — Scrum Master**).
- **After completing ANY task, update in the same commit:**
  - Check off completed items (`- [x]`), update the **API & Screen Readiness Registry** and **Activity Log** in `team/developer/PROGRESS.md` (or the active role's `PROGRESS.md`).
  - Update the corresponding story status (`IN_PROGRESS` / `READY_FOR_QA` / `PASSED` / `ACCEPTED`) in `team/PROJECT_STATUS.md`.
  - When resolving an `OPEN` bug from `team/qa/BUGS_AND_DEFECTS.md`, mark it `FIXED_READY_FOR_RETEST` with commit notes (leave `VERIFIED_CLOSED` for QA).

## 2. Tech Stack & Architecture
- **Frontend (`frontend/`):** React 18+ (**JavaScript `.jsx` only — do NOT use TypeScript**), Vite, Tailwind CSS, `@supabase/supabase-js`. Hosted on Netlify.
- **Backend (`backend/`):** Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 / `psycopg` v3, `httpx` (async HTTP client), and an in-process `asyncio` Outbox Event Worker.
- **Database & Auth (`supabase/`):** Supabase PostgreSQL 17 (`ref: ivxnivbhtqzfuzketlku`, region `ap-south-1`, URL `https://ivxnivbhtqzfuzketlku.supabase.co`) + Supabase Auth.
  - **IMPORTANT:** The production/dev schema is **already provisioned** on Supabase. Read `supabase/migrations/20261208100500_init_lifecycle_hub_schema.sql` and match its exact table/column names and `CHECK` constraints. Never invent conflicting table names.

## 3. Authoritative Database Tables (`public`)
1. `user_profiles` (`user_id`, `email`, `full_name`, `role` in `['HR','IT_ADMIN','AUDITOR','MANAGER','EMPLOYEE','PAYROLL_ADMIN']`, `employee_id`)
2. `employees` (`id`, `employee_code`, `full_name`, `work_email`, `github_username`, `jira_account_id`, `job_role`, `department_team`, `manager_id`, `employment_status` in `['ACTIVE','ON_LEAVE','EXITED']`, `start_date`, `leave_start_date`, `exit_date`, `sequence_version`, `created_by`)
3. `lifecycle_events` (`id`, `employee_id`, `event_type`, `schema_version`, `sequence_version`, `idempotency_key`, `actor_user_id`, `payload`, `occurred_at`)
4. `connectors` (`id` in `['github_org','mock_workspace','jira_cloud','mock_payroll']`, `display_name`, `connector_kind`, `status`, `subscribed_events`, `self_service_password_url`, `simulate_fault_mode`, `config_summary`)
5. `access_mapping_rules` (`id`, `subject_type` in `['ROLE','TEAM']`, `subject_value`, `connector_id`, `target_grant`, `is_active`)
6. `event_deliveries` (`id`, `event_id`, `connector_id`, `employee_id`, `operation_action`, `delivery_status` in `['PENDING','PROCESSING','PAUSED','RETRY_SCHEDULED','SUCCEEDED','SUPERSEDED','FAILED']`, `attempt_count`, `max_attempts`, `next_attempt_at`, `http_status`, `sanitized_error`, `response_summary`, `is_replay`)
7. `access_grants` (`id`, `employee_id`, `connector_id`, `external_account_ref`, `grant_name`, `grant_status` in `['PENDING_INVITE','ACTIVE','REVOKED']`, `has_drift`, `observed_state`, `source_event_id`)
8. `mock_payroll_profiles` (`id`, `employee_id`, `synthetic_employee_ref`, `payroll_status` in `['ACTIVE','EXITED']`, `effective_hire_date`, `effective_exit_date`, `last_event_id`) — *Note: Payroll is Mock Payroll profile sync ONLY; do NOT build salary/deduction/payslip math.*
9. `audit_logs` (`id`, `occurred_at`, `actor_user_id`, `actor_label`, `employee_id`, `event_id`, `connector_id`, `action`, `outcome`, `details`) — *Protected by an append-only DB trigger forbidding `UPDATE`/`DELETE`.*

## 4. Non-Negotiable Engineering & Security Guardrails (OWASP Top 10)
- **Server-Side RBAC:** Verify the Supabase Bearer JWT on every protected FastAPI endpoint and resolve the caller's role from `public.user_profiles.role` (never trust client headers or `user_metadata`). Return HTTP `401` when unauthenticated and HTTP `403` when the role lacks permission or cross-record access is attempted.
- **Atomic Outbox Writes:** Every HR change (`POST /api/employees`, exit, role/team/manager/leave update) MUST commit the `employees` mutation, `lifecycle_events` row, `event_deliveries` rows, and `audit_logs` row inside **one database transaction**. If any write fails, roll back completely.
- **Idempotency & Sequence Ordering:**
  - Respect `(connector_id, event_id)` uniqueness (`is_replay = false`). Repeat deliveries of an already-succeeded action must be safe no-ops leaving 1 account and 1 grant.
  - Check `employee.employment_status` and `sequence_version` before applying grants: any delayed or replayed `employee.hired` / `role_changed` evaluated after an employee is `EXITED` MUST be marked `SUPERSEDED` and create zero active grants or payroll profiles.
- **Secret Hygiene & Sanitized Logs:** Never commit `.env` files, never send `SUPABASE_SECRET_KEY`, `GITHUB_ORG_TOKEN`, or `JIRA_API_TOKEN` to the frontend, and never write raw tokens, passwords, or password-reset links into `sanitized_error` or console logs.

## 5. Sprint Delivery Phasing & Git Conventions
- **Sprint 1 (Due 21 Dec 2026 — `US-01` to `US-17`):**
  - Auth (`US-01`..`US-05`): Sign-in, Sign-out, **Forgot password?**, Email reset completion, and **Change password** visible from Login.
  - HR Core (`US-06`..`US-09`): Register Hire, HR Directory Search/List, Employee Record Detail, Record Exit.
  - Connectors & Monitoring (`US-10`..`US-17`): View Connectors, **Mock Workspace** grant/revoke, **Real GitHub Organization** team invite/membership & org removal (`GITHUB_TEST_ORG` only!), duplicate delivery suppression, IT Delivery Inspector, HR Onboarding Progress badges.
- **Sprint 2 (`US-18` to `US-47`):** Role/Manager/Team/Leave transitions, Dynamic Mapping Rules UI, Out-of-order/Stale guards, **Real Jira Cloud Groups** (`POST`/`DELETE /rest/api/3/group/user`), **Mock Payroll** sync & Payroll Admin views, Targeted Retry & Replay, Inbound Webhook Drift detection, Security Audit views, Employee (+ external `Manage password` links) & Manager views.
- **Commit Messages:** Reference story IDs in commits, e.g. `feat(US-06): atomic employee hire and outbox event`.
