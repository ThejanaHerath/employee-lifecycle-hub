# Event-Driven Employee Lifecycle Hub

**Scenario 04 — Surge Global (`COMP50074` Group Project)**

Make one employee record the Single Source of Truth, publish every lifecycle change as a versioned event, and let connected real and mock platforms create, update, and revoke access automatically.

## Tech Stack
- **Frontend:** React (JavaScript + Vite) + Tailwind CSS + Supabase Auth Client (Netlify-ready)
- **Backend:** Python FastAPI + Async Outbox Event Worker + `httpx`
- **Database & Auth:** Supabase PostgreSQL 17 (`ap-south-1` Mumbai) + Supabase Auth (JWT + RBAC)
- **Connectors:**
  - **Real Connectors:** GitHub Organization REST API (Sprint 1) & Jira Cloud REST API v3 (Sprint 2)
  - **Sandbox Connectors:** Mock Workspace (Sprint 1) & Mock Payroll (Sprint 2)

## Repository Structure
- `frontend/` — React (Vite JS) role-scoped web portal (HR, IT Admin, Auditor, Manager, Employee, Payroll Admin)
- `backend/` — Python FastAPI REST API, Transactional Outbox dispatcher, and platform connectors
- `supabase/migrations/` — Versioned PostgreSQL 17 schema & Row-Level Security (RLS) migrations
- `docs/PROJECT_SPEC_AND_BACKLOG.md` — Master 47-story backlog & SMART Acceptance Criteria (`US-01` – `US-47`)
- `team/` — **Role-Isolated Progress & Multi-Agent Coordination Hub** (zero merge conflicts; read & updated by teammates and AI agents):
  - `team/PROJECT_STATUS.md` — Master story pipeline rollup (`BA Spec -> Dev Build -> QA Test -> PO Sign-Off`)
  - `team/developer/` — Developer progress, QA endpoint readiness & ADRs (**Thejana**)
  - `team/ba/` — BA progress, frozen data/event contracts & `diagrams/` (**Pasindu**)
  - `team/qa/` — QA test execution matrix & `BUGS_AND_DEFECTS.md` (**Sathushka**)
  - `team/scrum-master/` — Sprint governance, risk register & standups/minutes (**Janith**)

## Team
- **Thejana Herath (`CB017303`)** — Developer
- **Pasindu Yatiwella (`CB018860`)** — Business Analyst (BA)
- **Sathushka Weerakoon (`CB017304`)** — Quality Assurance (QA)
- **Janith Sathsara (`CB016392`)** — Scrum Master (SM)
