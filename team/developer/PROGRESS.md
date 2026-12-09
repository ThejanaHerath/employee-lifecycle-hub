# Developer Progress Tracker (`team/developer/PROGRESS.md`)

- **Owner:** **Thejana Herath** (`CB017303`) — **Developer**
- **Coding Assistants:** OpenAI Codex / Antigravity
- **Last Updated:** `2026-12-09`

> **Agent Rule:** Whenever you implement, test, or fix code in `backend/` or `frontend/`, check off the completed items below, update the **API & UI Readiness Table** so QA (`team/qa/`) knows what is testable, and append an entry to the **Developer Activity Log**.

---

## 1. Completed So Far (`DONE`)
- [x] Initialized GitHub monorepo `ThejanaHerath/employee-lifecycle-hub` (`frontend/`, `backend/`, `supabase/`, `docs/`, `team/`).
- [x] Created Supabase PostgreSQL 17 project `employee-lifecycle-hub` (`ivxnivbhtqzfuzketlku` in `ap-south-1` Mumbai).
- [x] Applied migration `20261208100500_init_lifecycle_hub_schema.sql` creating all 9 tables (`user_profiles`, `employees`, `lifecycle_events`, `connectors`, `access_mapping_rules`, `event_deliveries`, `access_grants`, `mock_payroll_profiles`, `audit_logs`).
- [x] Enabled Row-Level Security (RLS) on all 9 tables, created `private.get_my_role()` / `private.get_my_employee_id()` helpers, added append-only DB trigger on `audit_logs`, and verified **0 security warnings** via Supabase linter.
- [x] Seeded `connectors` (`github_org`, `mock_workspace`, `jira_cloud`, `mock_payroll`) and initial `access_mapping_rules`.
- [x] Configured `.gitignore`, `frontend/.env.example`, `backend/.env.example`, and hierarchical `AGENTS.md` context files for Codex.

---

## 2. Sprint 1 Remaining Development Tasks (Target: By 18 Dec 2026)

### Environment & Scaffolding
- [x] Install Python 3.12.10 for the Windows user and create `backend/.venv`.
- [x] Configure `SUPABASE_SECRET_KEY` and the Session Pooler `DATABASE_URL` in git-ignored `backend/.env`.
- [ ] Configure `GITHUB_TEST_ORG` and `GITHUB_ORG_TOKEN` in git-ignored `backend/.env`.
- [ ] Create dedicated GitHub Education Test Organization (e.g., `surge-lifecycle-sandbox`) with teams `engineering`, `qa`, `product`.
- [x] Scaffold `backend/` FastAPI application (`app/main.py`, `app/config.py`, `app/db.py`, `app/auth.py`, `requirements.txt`, `pytest` setup).
- [x] Scaffold `frontend/` React (**JavaScript `.jsx`**) + Vite + Tailwind CSS + `@supabase/supabase-js` client.
- [x] Build the six-role seed helper with preview and explicit apply options.
- [x] Seed the six synthetic role accounts in hosted Supabase Auth and `public.user_profiles`, then verify their assigned roles.

### Group A — Authentication & Password Security (`US-01` – `US-05`)
- [x] `US-01`: Sign-in screen + FastAPI JWT verification & `require_roles(...)` dependency guards (`401` / `403`).
- [x] `US-02`: Sign-out action clearing session & locking protected routes.
- [x] `US-03`: **Forgot password?** link on login opening work-email reset request (neutral confirmation + rate limiting).
- [x] `US-04`: Reset-password completion via Supabase PKCE and an opt-in local captured inbox.
- [x] `US-05`: **Change password** entry from sign-in and the workspace requiring active session + current-password verification.

### Group B — HR Employee Directory, Hire & Exit (`US-06` – `US-09`)
- [x] `US-06`: `POST /api/employees` & HR Register Hire form committing `employees` + `lifecycle_events` (`employee.hired`, `seq=1`) + `event_deliveries` + `audit_logs` in **one atomic DB transaction** (rejecting duplicates `409` & non-HR `403`).
- [x] `US-07`: `GET /api/employees?q=` & HR Employee Directory search/list (restricted from unauthorized roles).
- [x] `US-08`: `GET /api/employees/{id}` & HR Employee Record Detail screen.
- [x] `US-09`: `POST /api/employees/{id}/exit` & HR Exit modal atomically setting `EXITED`, incrementing `sequence_version`, and queuing `employee.exited` (blocking duplicate exits).

### Group C & D — Outbox Worker, Real GitHub + Mock Workspace & Monitoring (`US-10` – `US-17`)
- [x] `US-10`: `GET /api/connectors` & IT Admin Configured Connectors view.
- [x] `US-11` & `US-13`: Async Outbox Worker (`FOR UPDATE SKIP LOCKED`) + `MockWorkspaceConnector` granting on hire and revoking on exit, plus Mock Workspace Sandbox viewer tab.
- [x] `US-12` & `US-14`: `GitHubOrgConnector` scoped to `GITHUB_TEST_ORG` for team membership, invitations, observation and revocation.
- [x] `US-15`: Idempotent delivery enforcement (`(connector_id, event_id)` deduplication + `POST /api/events/{id}/simulate-duplicate` demo endpoint).
- [x] `US-16`: `GET /api/deliveries` & IT Admin Delivery Inspector (showing dispatch status vs. observed access & sanitized failure reasons).
- [x] `US-17`: HR Per-Employee Onboarding/Offboarding Progress summary badges (`PENDING` / `COMPLETE` / `FAILED`).
  - GitHub onboarding stays `PENDING` while the grant is `PENDING_INVITE`, then moves to `COMPLETE` when the grant is `ACTIVE`. The IT inspector shows dispatch separately from observed membership.

---

## 3. Sprint 2 Development Backlog (`US-18` – `US-47` · After 21 Dec)
- [ ] `US-18`–`US-21`: Role change, Manager change, Team move, and Leave start endpoints & UI modals.
- [ ] `US-22`–`US-26`: Create/Edit Access Mapping Rules UI, Out-of-order & `SUPERSEDED` stale-event guard, Role/Team grant reconciliation.
- [ ] `US-27`–`US-29`: **Real Jira Cloud Connector** (`JiraCloudConnector` managing Jira Users & User Groups via REST API v3).
- [ ] `US-30`–`US-33`: **Mock Payroll Connector** (hire creates active mock profile, exit sets `EXITED`) + Payroll Admin read-only views.
- [ ] `US-34`–`US-35`: Targeted single-delivery **Retry** and safe event **Replay** endpoints & UI controls.
- [ ] `US-36`–`US-37`: Inbound signed GitHub/Mock webhook endpoint with field-ownership checks & Drift Discrepancy UI.
- [ ] `US-38`–`US-39`: Security Auditor chronological access history & immutable audit detail views.
- [ ] `US-40`–`US-44`: Employee Self-Service portal (+ external **Manage password** links) & Department Manager direct-reports views.
- [ ] `US-45`–`US-47` *(Stretch)*: Auto-retry exponential backoff + Mock `503` fault toggle + Pause/Resume connector controls.

---

## 4. Live API & Screen Readiness Registry (For QA Handoff)

| Module / Endpoint Group | Related Stories | Status | Notes for Sathushka (QA) |
| :--- | :--- | :---: | :--- |
| Auth & Password Flows (`/login`, `/forgot-password`, `/reset-password`, `/change-password`, `/api/auth/*`) | `US-01`..`US-05` | `READY_FOR_QA` | Six confirmed roles seeded on hosted Supabase. Developer live verification passed using Supabase-generated reset links in the captured inbox. The local suite covers `TC-AUTH-01..15`. |
| HR Employees API & UI (`/employees`, `/api/employees`, `/api/employees/{id}/exit`) | `US-06`..`US-09` | `READY_FOR_QA` | `TC-HR-01..10` passed against disposable PostgreSQL 17 databases using the repository migration. The hosted directory returned `200` for HR and `403` for IT Admin. |
| Connectors & Outbox Worker (`Mock Workspace` + `Real GitHub Org`) | `US-10`..`US-15` | `READY_FOR_QA` | Verified seeded routing, Mock Workspace, duplicate suppression and mocked GitHub REST behavior. Live GitHub QA needs the sandbox org and token configured. |
| IT Delivery Inspector & HR Progress Badges (`/api/deliveries`, `/api/employees/{id}/setup-progress`) | `US-16`..`US-17` | `READY_FOR_QA` | IT sees the event envelope, dispatch status and observed access. HR sees platform progress for the current employee transition. |
| Six-page design prototype | Design review for lifecycle operations | Ready for design review | Figma frames, contrast and 189 prototype links are verified. The browser fixture also passed its interaction checks. [Design System](../../docs/design/design-system.md) · [Screen specs](../../README.md#design) |

---

## 5. Developer Activity Log
- **`2026-12-08` (Thejana + Antigravity):** Created public GitHub repo `ThejanaHerath/employee-lifecycle-hub`, provisioned Supabase Postgres 17 (`ivxnivbhtqzfuzketlku`, `ap-south-1`), applied 9-table schema + RLS + immutable audit trigger, configured `.env.example` templates, Codex `AGENTS.md` hierarchy, and multi-role `team/` progress tracking system.
- **`2026-12-08` (Thejana + Codex):** Built Milestone 1 (`US-01..05`) with local captured recovery mail and the hosted Supabase Auth adapter. Ran 24 pytest cases and the Vite production build. Browser-tested HR sign-in and sign-out, the change-password entry, and the reset request writing to the local inbox. Verified the seed helper in preview mode.
- **`2026-12-08` (Thejana + Codex):** Seeded and verified all six hosted roles, fixed the Windows psycopg event loop for the backend and seed helper, and verified live sign-out, recovery and password change. Built Milestone 2 (`US-06..09`), including the HR directory, record details, hire and exit. Ran all 39 pytest cases and the frontend build. Rollback and concurrent submissions were verified on disposable PostgreSQL. The browser smoke test covered hire, record detail, exit and search by work email.
- **`2026-12-09` (Thejana + Codex):** Built Milestone 3 (`US-10..17`) and verified the four hosted connector definitions and six seeded mappings. All 49 pytest cases and the Vite production build passed. The browser smoke test proved hire, one Mock Workspace grant, duplicate suppression, exit revocation and both IT and HR status views. The smoke test used disposable PostgreSQL and mocked GitHub.
- **`2026-12-09` (Codex):** Prepared a browser-based design review for the six operational screens. Checked 72 page, width and state combinations and the primary prototype flows.
- **`2026-12-10` (Codex):** Added the editable Figma design, responsive frames, review states and desktop prototype to the linked design review. Verified the native canvas and recorded the results in the design system.
