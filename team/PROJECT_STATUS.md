# Master Project Status & Story Pipeline (`PROJECT_STATUS.md`)

> **AI Agent Instruction:** Read this file first at the start of any coding, QA, BA, or PM session to see the live state of every Sprint 1 and Sprint 2 workstream. When you complete or verify a story, update both your role's `team/<role>/PROGRESS.md` and the story's row below.

- **Last Updated:** `2026-12-22`
- **Active Phase:** **Sprint 1 — Complete (`17/17` Jira Stories Done · `36/36` QA Cases `PASS` · `51/51` `pytest` `PASS`)** *(Sprint 1 Closed `2026-12-21`)*
- **Live Infrastructure Status:**
  - **Live Hosted Deployment (Vercel Services — `bom1` Mumbai):** `https://employee-lifecycle-hub.vercel.app` (Frontend SPA + FastAPI `/api/*` + Swagger `/docs`, auto-deploying from `main`, serverless inline outbox drain enabled for QA) (`READY`)
  - **GitHub Repository:** `https://github.com/ThejanaHerath/employee-lifecycle-hub` (`READY`)
  - **Supabase PostgreSQL 17 & Auth (`ap-south-1`):** `https://ivxnivbhtqzfuzketlku.supabase.co` — All 9 tables, FK indexes, RLS policies, append-only audit trigger, and seeded rules (`READY`)
  - **FastAPI Backend (`backend/`):** Hosted auth, atomic HR writes, outbox delivery and monitoring endpoints verified (`READY_FOR_QA`). GitHub REST coverage uses a mocked transport.
  - **React JS Frontend (`frontend/`):** Surge Crystal dark and light themes, six-role sign-in, HR directory and hire wizard, employee progress and exits, IT delivery inspector, connectors and Mock Workspace (`READY_FOR_QA`). Production build and local 1440px and 390px browser checks passed. See the [developer verification notes](developer/PROGRESS.md#5-developer-activity-log) for test scope.
  - **GitHub Test Organization (`GITHUB_TEST_ORG`):** `surge-lifecycle-sandbox` (`https://github.com/surge-lifecycle-sandbox`) with teams `engineering`, `qa`, and `product` created & token configured in `backend/.env` (`READY`)
  - **Jira Scrum Project (`t12thejana.atlassian.net`):** `ELH` (*Employee Lifecycle Hub*, Scrum Board `38`) — 9 Epics (`ELH-1..9`), 47 `"As a..."` User Stories (`ELH-10..56` with Story Points & 4-role assignees), 29 Sprint 1 Sub-tasks (`ELH-57..84`, `ELH-89`), 4 Sprint 1 Bugs (`ELH-85..88`), and **`ELH Sprint 1` (`21 Nov – 21 Dec 2026`) CLOSED on `2026-12-21`** (`17/17` Stories Done · `40/40` pts burned · `29/29` Sub-tasks Done · `4/4` Bugs Done · `50/50` items Done) (`CLOSED`)

---

## Design review

The [six-screen Figma design and clickable desktop prototype](../README.md#design) are ready for design review. Their fixtures demonstrate the Sprint 1 contracts and the proposed Sprint 2 interactions.

The editable user story map is ready for team review. It covers `US-01`–`US-47` by user activity and planned sprint. Each card includes its full story, backlog dependencies, and planned QA cases in a note. [Lucidchart user story map](https://lucid.app/lucidchart/9b3703d9-df9a-4254-8fa1-861511fcf7a3/edit?referringApp=chatgpt)

## Role Snapshot Summary

| Workstream | Owner | Completed | In Progress / Next Priority | Blockers |
| :--- | :--- | :--- | :--- | :--- |
| **Developer** | Thejana (`CB017303`) | Hosted auth, HR core, worker, connectors and monitoring (`US-01..17`); `surge-lifecycle-sandbox` org & teams configured; `BUG-002..004` fixed (`f5cb7b3`, `ELH-86..88`); Surge Crystal dual-theme frontend integrated (`5032bbc`, `ELH-89`); `51/51` PostgreSQL `pytest` + `3/3` component regressions + live Supabase atomic row verification `PASS` | Finalize Sprint 1 Report screenshots & live demo readiness | None |
| **Business Analyst** | Sathushka (`CB017304`) | 6 Personas, 47-story SMART AC spec, Full-System Use Case (`01`), 4 Sprint 1 Activity (`02A..02D`) & 4 Sequence (`03A..03D`) diagrams, 9-Table ERD (`04`) & System Flowchart (`05`) (`.drawio` + high-DPI `.png`), Surge Global interactive Sprint 1 UI mockup (`team/ba/mockups/surge-lifecycle-hub-mockup.html`), Slide-11 tables in `Sprint_1_Documentation_ELH.docx` | Embed exported PNG diagrams & UI wireframe screenshots into Sprint 1 Report, final PO story acceptance | None |
| **QA Engineer** | Pasindu (`CB018860`) | 36 test cases drafted and all `36/36` have scoped `PASS` evidence (33 live hosted UI/API/GitHub passes + local PostgreSQL `51/51` `pytest` + live Supabase DB row audit); `BUG-001` closed and `BUG-002..004` regressions `PASS` (`ELH-85..88` Done in Jira) | Formal QA defect sign-off & screenshot folder handoff (`EVIDENCE_INDEX.md`) | None |
| **Scrum Master** | Janith (`CB016392`) | Jira `ELH` Scrum board (`ELH-1..89`), Story Points, Roadmap PDF, `ELH Sprint 1` (`21 Nov – 21 Dec`) formally **CLOSED** (`50/50` items `Done`, `40/40` pts burned), `Sprint_1_Report_Completed.docx` compiled | Embed Jira Before/After (`EDELP` vs `ELH`) & Burndown screenshots into final Sprint 1 Report PDF | None |

---

## Sprint 1 Story Pipeline (`US-01` – `US-17` · 40 Points · Due 21 Dec 2026)

*Legend: `TODO` · `IN_PROGRESS` · `READY_FOR_QA` · `PASSED` · `ACCEPTED` · `BLOCKED`*

The 18 December Surge Crystal frontend revision remains implemented. 22 December QA live results, developer local PostgreSQL 16.2 verification (`51/51` automated backend tests `PASS`), and hosted Supabase PostgreSQL 17 row-count verification are reconciled below. See [execution evidence](developer/evidence/2026-12-22-sprint-1-verification.md). Jira `ELH Sprint 1` (ID `38`) was formally completed on `2026-12-21` (`50/50` items `Done`). PO sign-off remains pending.

| ID | Feature Summary | Pts | BA Spec & Design | Dev Build | QA Test (`TC-*`) | PO Sign-Off |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `US-01` | Role-scoped Sign In & Server-Side RBAC. Browser sign-in verified for all six hosted demo roles. | 2 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-AUTH-01..03`) | `PENDING` |
| `US-02` | Sign Out & Session Invalidation | 1 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-AUTH-04`) | `PENDING` |
| `US-03` | Forgot Password Reset Request (Login Link) | 2 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-AUTH-05..07`) | `PENDING` |
| `US-04` | Complete Password Reset via One-Time Email Link | 3 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-AUTH-08..11`) | `PENDING` |
| `US-05` | Authenticated Change Password Flow | 2 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-AUTH-12..15`) | `PENDING` |
| `US-06` | HR Register New Hire & Atomic `employee.hired` Outbox | 5 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-HR-01..05`, combined live/local; BUG-002/003/004 developer regression PASS, formal closure pending) | `PENDING` |
| `US-07` | HR Search & List Employee Directory | 2 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-HR-06..07`) | `PENDING` |
| `US-08` | HR Open Authoritative Employee Detail View | 1 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-HR-08`) | `PENDING` |
| `US-09` | HR Record Employee Exit & Atomic `employee.exited` | 2 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-HR-09..10`) | `PENDING` |
| `US-10` | IT Admin View Configured Connectors & Health | 1 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-CFG-01`) | `PENDING` |
| `US-11` | Mock Workspace Provision Mapped Access on Hire | 3 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-CON-01`) | `PENDING` |
| `US-12` | **Real GitHub Org** Invite / Team Membership on Hire | 5 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-GH-01..02`) | `PENDING` |
| `US-13` | Mock Workspace Revoke Managed Access on Exit | 2 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-CON-02`) | `PENDING` |
| `US-14` | **Real GitHub Org** Revoke Org/Invite Access on Exit | 3 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-GH-03`) | `PENDING` |
| `US-15` | Idempotent Event Delivery (Suppress Duplicates) | 3 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-IDEM-01..02`: live duplicate + local concurrent/uncertain retry) | `PENDING` |
| `US-16` | IT Admin Per-Event Connector Delivery Inspector | 2 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-MON-01..02`) | `PENDING` |
| `US-17` | HR Per-Hire Onboarding Setup Progress Badges | 1 | `READY` | `READY_FOR_QA` | `PASSED` (`TC-MON-03`) | `PENDING` |

---

## Sprint 2 Backlog Pipeline (`US-18` – `US-47` · 50 Core + 4 Stretch Points · Week 13)

| ID Range | Workstream Summary | Pts | Current State |
| :---: | :--- | :---: | :--- |
| `US-18` – `US-21` | Extended HR Transitions (Role, Manager, Team, Leave) | 6 | `DB_SCHEMA_READY` · Scheduled Sprint 2 |
| `US-22` – `US-26` | Dynamic Mapping Rules UI, Out-of-Order/Stale Guard & Reconciliation | 11 | `DB_SCHEMA_READY` · Scheduled Sprint 2 |
| `US-27` – `US-29` | **Real Jira Cloud** User Group Provisioning, Reconciliation & Revocation | 8 | `DB_SCHEMA_READY` · Scheduled Sprint 2 |
| `US-30` – `US-33` | **Mock Payroll** Profile Sync (Hire/Exit) & Payroll Admin Views | 7 | `DB_SCHEMA_READY` · Scheduled Sprint 2 |
| `US-34` – `US-35` | Targeted Single-Delivery Retry & Safe Event Replay | 5 | `DB_SCHEMA_READY` · Scheduled Sprint 2 |
| `US-36` – `US-37` | Inbound Signed Webhooks & Field-Ownership Drift Discrepancies | 4 | `DB_SCHEMA_READY` · Scheduled Sprint 2 |
| `US-38` – `US-39` | Immutable Security & Compliance Access Audit Views | 3 | `DB_SCHEMA_READY` · Scheduled Sprint 2 |
| `US-40` – `US-44` | Employee Self-Service (+ External Password Links) & Manager Team Views | 6 | `DB_SCHEMA_READY` · Scheduled Sprint 2 |
| `US-45` – `US-47` | *(Stretch)* Auto-Retry Backoff, Fault Toggle, Connector Pause & Resume | 4 | `DB_SCHEMA_READY` · Stretch Sprint 2 |
