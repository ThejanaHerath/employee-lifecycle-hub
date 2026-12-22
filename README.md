# Event-Driven Employee Lifecycle Hub

**Scenario 04 — Surge Global (`COMP50074` Group Project)**

Make one employee record the Single Source of Truth, publish every lifecycle change as a versioned event, and let connected real and mock platforms create, update, and revoke access automatically.

## Live Sprint 1 Deployment & Grading Index

| Deliverable / Resource | Location | Sprint 1 Verification Status |
| :--- | :--- | :--- |
| **Live Web Application (Vercel `bom1`)** | [https://employee-lifecycle-hub.vercel.app](https://employee-lifecycle-hub.vercel.app) | **Live** — Surge Crystal React SPA + FastAPI `/api/*` + inline outbox drain |
| **Live OpenAPI / Swagger Docs** | [https://employee-lifecycle-hub.vercel.app/docs](https://employee-lifecycle-hub.vercel.app/docs) | **Live** — Role-guarded REST endpoints & `/api/health` (`200 OK`) |
| **Real GitHub Sandbox Org** | [https://github.com/surge-lifecycle-sandbox](https://github.com/surge-lifecycle-sandbox) | **Live** — Seeded teams (`engineering`, `qa`, `product`) for `US-12` & `US-14` |
| **Master Status & Story Pipeline** | [`team/PROJECT_STATUS.md`](team/PROJECT_STATUS.md) | **`17/17` Sprint 1 Stories (`US-01`–`US-17` · `40/40` pts) `Done`** |
| **47-Story Backlog & Story Map** | [`docs/PROJECT_SPEC_AND_BACKLOG.md`](docs/PROJECT_SPEC_AND_BACKLOG.md) · [Lucidchart Story Map](https://lucid.app/lucidchart/9b3703d9-df9a-4254-8fa1-861511fcf7a3/edit?referringApp=chatgpt) | **Complete** — SMART Acceptance Criteria across all 6 personas |
| **BA UML, 9-Table ERD & Mockups** | [`team/ba/diagrams/`](team/ba/diagrams/) · [`team/ba/DATA_AND_RULE_CONTRACTS.md`](team/ba/DATA_AND_RULE_CONTRACTS.md) | **Complete** — Use Case (`01`), Activity (`02A..D`), Sequence (`03A..D`), ERD (`04`), Flowchart (`05`) |
| **QA 36/36 Test Suite & Evidence** | [`team/qa/SPRINT_1_MANUAL_TEST_CASES.md`](team/qa/SPRINT_1_MANUAL_TEST_CASES.md) · [`team/qa/EVIDENCE_INDEX.md`](team/qa/EVIDENCE_INDEX.md) · [`team/qa/evidence/`](team/qa/evidence/) | **`36/36` Cases `PASS`** · `4/4` Defects resolved ([`BUGS_AND_DEFECTS.md`](team/qa/BUGS_AND_DEFECTS.md)) |
| **Automated `pytest` & DB Proof** | [`team/developer/evidence/2026-12-22-sprint-1-verification.md`](team/developer/evidence/2026-12-22-sprint-1-verification.md) | **`51/51` PostgreSQL `pytest` `PASSED`** (`0` failed, `0` skipped) + `3/3` UI component checks |
| **Scrum Governance & Standups** | [`team/scrum-master/PROGRESS.md`](team/scrum-master/PROGRESS.md) · [Jira `ELH` Board `38`](https://t12thejana.atlassian.net/jira/software/c/projects/ELH/boards/38) | **`ELH Sprint 1` Closed (`50/50` Jira items `Done`)** |

## Tech Stack
- **Frontend:** React (JavaScript `.jsx` + Vite) + Tailwind CSS + Surge Crystal Dual-Theme UI (Dark Obsidian & Light Porcelain)
- **Backend:** Python 3.12 + FastAPI + Async Outbox Event Worker (`FOR UPDATE SKIP LOCKED` + serverless inline drain) + `httpx` + `pytest`
- **Hosting:** Unified Vercel Services (`bom1` Mumbai) auto-deploying from `main` ([`vercel.json`](vercel.json))
- **Database & Auth:** Supabase PostgreSQL 17 (`ap-south-1` Mumbai, 9 tables + RLS + append-only `audit_logs` trigger) + Supabase Auth (JWT + RBAC)
- **Connectors:**
  - **Real Connectors:** GitHub Organization REST API (Sprint 1) & Jira Cloud REST API v3 User Groups (Sprint 2)
  - **Sandbox Connectors:** Mock Workspace (Sprint 1) & Mock Payroll Profile Sync (Sprint 2)

## Repository Structure
- `frontend/` — React (Vite JS) role-scoped web portal (HR, IT Admin, Auditor, Manager, Employee, Payroll Admin)
- `backend/` — Python FastAPI REST API, Transactional Outbox dispatcher, and platform connectors
- `supabase/migrations/` — Versioned PostgreSQL 17 schema & Row-Level Security (RLS) migrations
- `docs/PROJECT_SPEC_AND_BACKLOG.md` — Master 47-story backlog & SMART Acceptance Criteria (`US-01` – `US-47`)
- `team/` — **Role-Isolated Progress & Multi-Agent Coordination Hub** (zero merge conflicts; read & updated by teammates and AI agents):
  - `team/PROJECT_STATUS.md` — Master story pipeline rollup (`BA Spec -> Dev Build -> QA Test -> PO Sign-Off`)
  - `team/developer/` — Developer progress, QA endpoint readiness & ADRs (**Thejana**)
  - `team/ba/` — BA progress, frozen data/event contracts & `diagrams/` (**Sathushka**)
  - `team/qa/` — QA test execution matrix & `BUGS_AND_DEFECTS.md` (**Pasindu**)
  - `team/scrum-master/` — Sprint governance, risk register & standups/minutes (**Janith**)

## Design

[Figma design](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW) · [Figma prototype](https://www.figma.com/proto/jJh11GQJXFuzwnND2l5dUW/Employee-Lifecycle-Hub-UI?page-id=0%3A1&node-id=12-738&starting-point-node-id=12-738) · [Browser prototype source](docs/design/prototype/index.html) · [Design System](docs/design/design-system.md) · [Assumptions and Figma access](docs/design/assumptions.md#review-format)

The prototype uses synthetic fixtures from the repository's event contracts. Each screen has Success, Loading, Empty and Error previews. The workspace layouts cover 1440 px desktop, 1024 px tablet and 390 px mobile.

| Screen | Design specification |
| --- | --- |
| Dashboard | [KPIs, event volume and system health](docs/design/01-dashboard.md) |
| Live Event Stream | [Filters, delivery outcomes and JSON inspector](docs/design/02-event-stream.md) |
| Employee Lifecycle Timeline | [Employee changes and observed access](docs/design/03-employee-lifecycle-timeline.md) |
| Workflow & Rules Builder | [Access mappings and dry runs](docs/design/04-workflow-rules-builder.md) |
| Services & Integrations | [Event flow and connector details](docs/design/05-services-integrations.md) |
| Audit Log & Notifications | [History, targeted retry and alerts](docs/design/06-audit-log.md) |

## Run Milestone 1 locally

From the repository root in PowerShell, install the backend dependencies and start the API.

```powershell
Set-Location backend
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements-dev.txt
$env:AUTH_MODE = 'test'
$env:DEV_MAIL_CAPTURE = 'true'
$env:DEV_TEST_PASSWORD = Read-Host 'Choose a disposable test password of at least 12 characters' -MaskInput
.venv/Scripts/python.exe -m uvicorn app.main:app --loop app.db:database_loop_factory --host 127.0.0.1 --port 8000
```

In another terminal, run `npm ci` and `npm run dev` in `frontend/`, then open [localhost:5173](http://localhost:5173). Use a synthetic account such as `hr@surge-demo.test` and the disposable password you entered. List all six test logins with `.venv/Scripts/python.exe -m app.seed_test_accounts` from `backend/`. The test accounts and their sessions reset when the API restarts.

After requesting a reset, open the account's HTML message under `backend/.dev-mail/` and follow its link. The inbox lives on the API machine and each file is replaced by the next reset request for that address. The API never serves the inbox over HTTP. Close the message and remove the local inbox files after QA.

Run `.venv/Scripts/python.exe -m pytest -q` in `backend/` and `npm run build` in `frontend/` to reproduce the verification.

### Hosted Supabase

Use `AUTH_MODE=supabase` in a new backend terminal with the project URL, publishable key, secret key, and `DATABASE_URL` set in `backend/.env`. The database account must read `public.user_profiles` and `auth.sessions` so the API can deny signed-out tokens immediately. The frontend only uses its project URL, publishable key, and API base URL.

Allow `http://localhost:5173/reset-password` in Supabase Auth URL Configuration. Use `DEV_MAIL_CAPTURE=false` for normal email recovery, and open hosted reset links in the same browser profile that requested them. Use `DEV_MAIL_CAPTURE=true` for the local demo with the six synthetic accounts. In that mode the API generates the Supabase link without SMTP and puts it in the local inbox.

From `backend/`, run `.venv/Scripts/python.exe -m app.seed_test_accounts --apply` to create or sync the six synthetic identities and their role profiles. The helper asks for initial passwords only when an account is new.

## Verify the HR workflows

Sign in as HR and open **Employee directory** to search employees, register hires and record exits. Each hire and exit commits the employee change, outbox event, initial deliveries and audit entry in one PostgreSQL transaction.

Use a disposable local PostgreSQL 17 instance to run `TC-HR-01` through `TC-HR-10` alongside the auth tests. The test fixture creates temporary databases and applies the repository migration with a minimal local Auth schema.

```powershell
docker run --rm -d --name elhub-postgres-test -p 127.0.0.1:55432:5432 -e POSTGRES_PASSWORD=lifecycle-local-test postgres:17
# Run the following once PostgreSQL is ready, from backend/
$env:HR_TEST_DATABASE_URL = 'postgresql://postgres:lifecycle-local-test@127.0.0.1:55432/postgres'
.venv/Scripts/python.exe -m pytest -q
docker stop elhub-postgres-test
```

## Run the Sprint 1 connector demo

The backend processes due outbox deliveries automatically. Set `OUTBOX_WORKER_ENABLED=false` to keep queued deliveries from dispatching during inspection. To exercise live GitHub, set `GITHUB_TEST_ORG` to the dedicated sandbox organization with the `engineering`, `qa`, and `product` teams, and configure `GITHUB_ORG_TOKEN` with access to manage sandbox membership. Use a test GitHub username for the full invite, acceptance, and offboarding flow.

1. As HR, hire a Software Engineer, QA Engineer, or Product Manager. Open the employee's onboarding progress.
2. As IT Admin, open **Mock Workspace Sandbox** to check the active account and its grant. In **Delivery inspector**, compare **Request dispatch** with **Observed platform access** and select **Simulate duplicate delivery** on the hire event.
3. As HR, record the exit. Check offboarding progress and verify the deactivated mock account and revoked grant in the IT console.

The worker retries transient connector failures up to the delivery's attempt limit. It can cancel a pending email-only GitHub invitation by invitation ID. After an email-only invitation is accepted, the GitHub username is required to identify and revoke the member reliably.

## Team
- **Thejana Herath (`CB017303`)** — Developer
- **Sathushka Weerakoon (`CB017304`)** — Business Analyst (BA)
- **Pasindu Yatiwella (`CB018860`)** — Quality Assurance (QA)
- **Janith Sathsara (`CB016392`)** — Scrum Master (SM)
