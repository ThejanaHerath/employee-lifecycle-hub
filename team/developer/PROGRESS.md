# Developer Progress Tracker (`team/developer/PROGRESS.md`)

- **Owner:** **Thejana Herath** (`CB017303`) — **Developer**
- **Coding Assistants:** OpenAI Codex / Antigravity
- **Last Updated:** `2026-12-22`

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
- [x] Configure `GITHUB_TEST_ORG` and `GITHUB_ORG_TOKEN` in git-ignored `backend/.env`.
- [x] Create dedicated GitHub Education Test Organization (e.g., `surge-lifecycle-sandbox`) with teams `engineering`, `qa`, `product`.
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
- [x] Matched the Surge login reference in React and Tailwind and verified the desktop and mobile layout, keyboard form controls, and local sign-in and recovery (`US-01`, `US-03`, `US-05`).
- [x] Updated the login to the Surge dark-glass design and checked the failed sign-in state at 1440 × 810 and the form-first layout at 390px (`US-01`).
- [x] Integrated the Surge Crystal Dark Obsidian and Light Porcelain themes across authentication, navigation and all six workspaces. Kept the existing session, recovery and role checks (`US-01..05`).

### Group B — HR Employee Directory, Hire & Exit (`US-06` – `US-09`)
- [x] `US-06`: `POST /api/employees` & HR Register Hire form committing `employees` + `lifecycle_events` (`employee.hired`, `seq=1`) + `event_deliveries` + `audit_logs` in **one atomic DB transaction** (rejecting duplicates `409` & non-HR `403`).
- [x] `US-07`: `GET /api/employees?q=` & HR Employee Directory search/list (restricted from unauthorized roles).
- [x] `US-08`: `GET /api/employees/{id}` & HR Employee Record Detail screen.
- [x] `US-09`: `POST /api/employees/{id}/exit` & HR Exit modal atomically setting `EXITED`, incrementing `sequence_version`, and queuing `employee.exited` (blocking duplicate exits).
- [x] Added the workforce chart, searchable Lifecycle Activity directory, four-step hire wizard and themed employee record. Retained the mapped selects, manager filtering, manager badges and exit lock (`US-06..09`).

### Group C & D — Outbox Worker, Real GitHub + Mock Workspace & Monitoring (`US-10` – `US-17`)
- [x] `US-10`: `GET /api/connectors` & IT Admin Configured Connectors view.
- [x] `US-11` & `US-13`: Async Outbox Worker (`FOR UPDATE SKIP LOCKED`) + `MockWorkspaceConnector` granting on hire and revoking on exit, plus Mock Workspace Sandbox viewer tab.
- [x] `US-12` & `US-14`: `GitHubOrgConnector` scoped to `GITHUB_TEST_ORG` for team membership, invitations, observation and revocation.
- [x] `US-15`: Idempotent delivery enforcement (`(connector_id, event_id)` deduplication + `POST /api/events/{id}/simulate-duplicate` demo endpoint).
- [x] `US-16`: `GET /api/deliveries` & IT Admin Delivery Inspector (showing dispatch status vs. observed access & sanitized failure reasons).
- [x] `US-17`: HR Per-Employee Onboarding/Offboarding Progress summary badges (`PENDING` / `COMPLETE` / `FAILED`).
  - GitHub onboarding stays `PENDING` while the grant is `PENDING_INVITE`, then moves to `COMPLETE` when the grant is `ACTIVE`. The IT inspector shows dispatch separately from observed membership.
- [x] Connected the Crystal IT screens to the existing delivery, connector and Mock Workspace APIs. Kept duplicate simulation behind **QA / Demo Mode** and added a polling progress preview to Lifecycle Activity (`US-10..17`).

---

### Sprint 1 final verification — 22 December
- [x] Full backend suite executed against disposable loopback PostgreSQL 16.2: 51 passed, 0 failed, 0 skipped.
- [x] TC-HR-01 atomic hire, TC-HR-04 rollback (three variants), and TC-IDEM-02 overlapping/uncertain-retry tests passed; TC-HR-03 additional API/DB checks passed.
- [x] BUG-002/003/004 existing fixes passed component regression; BUG-004 local database API regression passed. Production Vite build passed.
- [x] Added stricter per-connector account/grant and succeeded-attempt no-repeat assertions to the two existing idempotency regression tests.
- [ ] QA owner reviews regression evidence and formally closes BUG-002..004; PO signs off.
- [ ] Attach report-ready screenshots and updated test evidence to the submission.

See [verification results and reproduction steps](evidence/2026-12-22-sprint-1-verification.md). Production Supabase/PostgreSQL 17 and real GitHub were not modified or independently rerun by this developer session.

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

| Module / Endpoint Group | Related Stories | Status | Notes for Pasindu (QA) |
| :--- | :--- | :---: | :--- |
| Surge Crystal frontend | `US-01..17` | `READY_FOR_QA` | Check both themes at 1440px and 390px. Retest `BUG-002..004` in step 2, the wizard heading and HR manager badges. Compare the directory progress preview with employee detail. In IT, expand a delivery to inspect JSON and enable **QA / Demo Mode** to test duplicate handling. Hosted connector checks recorded by QA on 22 Dec; local HireWizard component regression for BUG-002..004 and production build passed. Formal QA defect closure pending. |
| Auth & Password Flows (`/login`, `/forgot-password`, `/reset-password`, `/change-password`, `/api/auth/*`) | `US-01`..`US-05` | `READY_FOR_QA` | Verified sign-in, role routing, and sign-out in the browser for all six hosted demo accounts. The dark-glass login was checked at 1440 × 810 and 390px with the local test provider. Hosted password recovery was verified with the captured inbox. The local suite covers TC-AUTH-01 through TC-AUTH-15 and a database timeout after accepted credentials. |
| HR Employees API & UI (`/employees`, `/api/employees`, `/api/employees/{id}/exit`) | `US-06`..`US-09` | `READY_FOR_QA` | `TC-HR-01..10` passed against disposable PostgreSQL 17 databases using the repository migration. The hosted directory returned `200` for HR and `403` for IT Admin. 22 Dec local PostgreSQL atomic hire, rollback, validation, manager and exit checks all passed. |
| Connectors & Outbox Worker (`Mock Workspace` + `Real GitHub Org`) | `US-10`..`US-15` | `READY_FOR_QA` | Verified seeded routing, Mock Workspace, duplicate suppression and mocked GitHub REST behavior. 22 Dec live QA recorded successful sandbox GitHub provisioning/revocation. Local parallel worker/uncertain retry tests passed with mocked REST and stricter account/grant counts. |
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
- **`2026-12-10` (Thejana + Antigravity):** Redesigned the React frontend (`App.jsx`, `Employees.jsx`, `ITConsole.jsx`, `ui.jsx`, `style.css`) based on the BA × UX consensus dashboard architecture: replaced the dead-end `/workspace` lobby with a split enterprise Auth experience and persistent role-scoped SPA app shell, upgraded HR Directory to a live Master-Detail split with status filters, `Seq v*` contract pills, conditional leave/exit disclosure, and live `SetupProgress` preview (`US-06..09`, `US-17`), and upgraded IT Console to a filterable Two-Column Truth Table (`Request Dispatch` vs. `Observed Platform Access`) with a docked Event JSON & Diagnostics Inspector and header `QA / Demo Mode` toggle (`US-10..16`). Verified clean `npm run build`.
- **`2026-12-14`** — Implemented the Surge login reference and verified empty initial fields, consistent credential errors, password visibility, keyboard submission, HR and IT routing, and the password recovery and change-password entry points. The Vite build and 25 auth tests passed.
- **`2026-12-14`** — Recreated the folded-ribbon backdrop in CSS, applied the glass treatment to the sign-in card, and removed the workflow diagram from the login. Verified keyboard focus, Enter submission, the password toggle, HR redirect, and both password links with the local test provider. The Vite build and 25 auth tests passed.
- **`2026-12-14`** — Diagnosed a local PostgreSQL connectivity timeout after Supabase accepted HR credentials. Bounded the database session check and browser API requests. Verified that the login displays a service error and re-enables Sign in. The Vite build and 26 auth tests passed.
- **`2026-12-14`** — Reset the five approved hosted demo account passwords after confirming the credential mismatch. Verified that all six demo accounts reach their assigned workspaces and can sign out through the browser (`US-01`, `US-02`).
- **`2026-12-16` (Thejana + Antigravity):** Fixed `BUG-002`, `BUG-003`, and `BUG-004` (`US-06`, `US-08`). Replaced free-text `<input list=...>` + `<datalist>` fields for `job_role` and `department_team` with native `<select>` dropdowns (`HireSelect`) and replaced raw `` (`Seq v1`) `` backticks with a styled `<code>` pill in `frontend/src/Employees.jsx`. Added `is_manager` migration (`supabase/migrations/20261216120000_add_employee_is_manager.sql`), applied it to live Supabase, deleted scratch `Januli` test records, and seeded 3 active department managers (`MGR-001` Roshan Jayawardena, `MGR-002` Nimali Perera, `MGR-003` Kasun Wijesinghe; mirrored in `supabase/seed_managers.sql`). Added `managers_only=true` filtering + server-side `422` manager validation (`backend/app/employees.py`, `backend/app/routers/employees.py`), `ManagerBadge` on HR Directory/Detail views, and `test_bug_004_only_active_managers_are_listed_and_accepted_as_manager` in `backend/tests/test_employees_api.py`. Verified clean `vite build`, `27 passed, 24 skipped` non-Docker `pytest`, and live Supabase `search_directory(managers_only=True)` query.
- **`2026-12-18` (Thejana + Codex)** — Integrated Surge Crystal for `US-01..17` on Tailwind v3. Sign-in starts empty and routes by the FastAPI profile. HR headcount covers all directory pages and excludes exits. IT totals cover the current delivery page. The four Sprint 2 roles can manage their hub credentials. No prototype accounts, role switcher or simulated Sprint 2 actions ship in the app.
  - `npm run build` passed without warnings. Local Edge checks covered 16 screens and states in both themes at 1440px and 390px (64 captures). FastAPI test auth covered all six roles, sign-out, password change and captured email recovery. Browser tests checked the 20-second timeout, PKCE challenge and verifier matching, and opening a second reset link in the same tab.
  - Browser-only API fixtures covered search, pagination, manager badges and filtering, native selects, `Seq v1`, UUID and null submissions, duplicate hire and exit conflicts, progress polling, dispatch versus observed access, JSON, sanitized errors, duplicate simulation, connectors and Mock Workspace. Docker was unavailable. Hosted Supabase, database transactions and external GitHub operations were outside this UI verification run. QA retest statuses remain unchanged.
- **`2026-12-18` (Thejana + Antigravity):** Deployed full Sprint 1 stack (Vite React frontend + FastAPI Python 3.12 backend) as a single Vercel Services project (`employee-lifecycle-hub`, region `bom1` Mumbai) at `https://employee-lifecycle-hub.vercel.app` (Swagger `/docs` + `/api/health`). Added root `vercel.json` and serverless inline outbox drain (`OUTBOX_INLINE_DRAIN=true`, keeping continuous background `OutboxWorker` intact for local & future Azure deployment). Verified `200` on `/api/health`, `/docs`, `/openapi.json`, `/`, `/login`, `/assets/surge-backdrop.jpg`, and `401` on `/api/auth/me` & invalid `/api/auth/sign-in`.

- **`2026-12-22` (Thejana / Codex verification):** Isolated PostgreSQL 16.2 fixture + all repository migrations and pinned backend requirements: full suite 51 passed, 0 failed, 0 skipped. TC-HR-01 verified exactly one employee and event, two subscribed deliveries and one audit; TC-HR-04 returned 500 and rolled back all writes in three injected failure cases; TC-IDEM-02 proved SKIP LOCKED, exactly one account/grant per connector and no duplicated mocked GitHub write even after uncertain timeout/retry. Added stronger assertions to existing idempotency tests, reran full suite. Tested HireWizard component BUG-002..004 against synthetic managers and compiled original frontend successfully. No application code or live data modified. See evidence for test scope.
- **`2026-12-22` (Thejana + Antigravity — Live Supabase DB Audit):** Executed read-only SQL verification on hosted Supabase PostgreSQL 17 (`ivxnivbhtqzfuzketlku`) confirming QA's live hires/exits committed atomically: active hire `QA-GH-002` holds `sequence_version=1`, `1` `lifecycle_events` row, `2` `event_deliveries` rows, `1` active Mock Workspace `access_grants` row, and `3` `audit_logs` rows; exited hires (`QA-TEST-001`, `QA-EXIT-001`, `QA-MOCK-001`, `QA-GH-001`) hold `employment_status='EXITED'`, `sequence_version=2`, `2` `lifecycle_events` rows, `4` `event_deliveries` rows, and `2` revoked `access_grants` rows (including `QA-GH-001` after `TC-IDEM-01` duplicate simulation, with `7` immutable `audit_logs` rows and zero duplicate grants); duplicate-email test `QA-TEST-002` (`TC-HR-02`) wrote `0` rows across all tables.
- **`2026-12-22` (Thejana + Antigravity — Brand Favicon):** Added Surge Crimson (`#E52437`) `S` favicon assets (`frontend/public/favicon.svg`, multi-size `favicon.ico`, `apple-touch-icon.png`) linked in `frontend/index.html`, verified clean `vite build`, and deployed to Vercel (`https://employee-lifecycle-hub.vercel.app`).
