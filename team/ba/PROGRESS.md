# Business Analyst Progress Tracker (`team/ba/PROGRESS.md`)

- **Owner:** **Sathushka Weerakoon** (`CB017304`) — **Business Analyst (BA) & Product Owner Proxy**
- **Last Updated:** `2026-12-22`

> **How to Use:** Check off items (`- [x]`) as wireframes, diagrams, and User Story spec tables are completed, add links/files in `team/ba/diagrams/`, and update the **Product Owner Story Sign-Off** status once QA passes each feature.

---

## 1. Completed So Far (`DONE`)
- [x] Elicited client requirements from Surge Global Scenario 04 brief and lecturer feedback (including Dec 8 Login **Forgot password?** & **Change password** requirement).
- [x] Defined all 6 End-User Personas (*Nadeesha* HR, *Kavindu* IT Admin, *Dilani* Auditor, *Roshan* Manager, *Amaya* Employee, *Chaminda* Payroll Admin).
- [x] Finalized and decomposed the 47-story Master Product Backlog (`US-01` – `US-47`) with SMART Acceptance Criteria (`docs/PROJECT_SPEC_AND_BACKLOG.md`).
- [x] Documented formal scope refinement from in-hub salary/payslip math to **Mock Payroll Profile Sync** for the Change Management record.
- [x] Created editable `draw.io` **Use Case Diagram** (`diagrams/01_Use_Case_Diagram.drawio`) and **27-Tab Master Activity Diagrams Workbook** (`diagrams/02_Activity_Diagrams_Lifecycle_Flows.drawio` — combining 2 End-to-End Swimlane + Fork/Join diagrams `AD-00A`/`AD-00B` with all 25 per-use-case diagrams `AD-01`–`AD-25` covering `US-01`–`US-47`).
- [x] Froze canonical Employee fields, Event `v1.0` JSON envelope, Role-to-Grant mappings, and Field-Ownership rules (`DATA_AND_RULE_CONTRACTS.md`).
- [x] Reviewed the Sprint 1 frontend from the BA and UX/UI perspectives and evaluated the proposed sign-in, HR, and IT layouts with sample data (`US-01`–`US-17`).
- [x] Created an editable user story map for all 47 stories across Sprint 1, Sprint 2 core, and Sprint 2 stretch. [Lucidchart user story map](https://lucid.app/lucidchart/9b3703d9-df9a-4254-8fa1-861511fcf7a3/edit?referringApp=chatgpt)

---

## 2. Sprint 1 Remaining BA Deliverables (Due Before 21 Dec 2026)

### UI Wireframes & Interactive Surge Global Mockups (Target: By 10 Dec 2026)
- [x] **Wireframe 1:** Login screen showing **Forgot password?**, **Reset password**, and **Change password** flows (`US-01`–`US-05`) — Surge dark obsidian crimson-glass theme.
- [x] **Wireframe 2:** HR Employee Directory + Register New Hire form (`US-06`, `US-07`) — Surge light editorial theme.
- [x] **Wireframe 3:** HR Employee Record Detail view showing Per-Platform Onboarding Progress badges & Record Exit modal (`US-08`, `US-09`, `US-17`).
- [x] **Wireframe 4:** IT Admin Configured Connectors cards + Per-Event Delivery Inspector (`US-15` duplicate simulation & `v1.0` JSON) + Mock Workspace Sandbox tab (`US-10`–`US-16`).
- *Interactive Clickable HTML Mockup:* `team/ba/mockups/surge-lifecycle-hub-mockup.html` *(press `H` to hide the prototype switcher bar for clean report screenshots)*

### UML & Database Design Artifacts (Target: By 11 Dec 2026)
- [x] Review `01_Use_Case_Diagram.drawio` & `02_Sprint1_Activity_Diagrams.drawio` (plus `02_Activity_Diagrams_Lifecycle_Flows.drawio`) and export high-DPI PNGs (`01_Use_Case_Diagram.png`, `02A`–`02D`) into `team/ba/diagrams/` and `Project Management/UML_Diagrams/`.
- [x] Create **`03_Sprint1_Sequence_Diagrams.drawio`** (4 Sprint 1 core functions: Auth & PKCE Recovery, Register Hire & Atomic Outbox, Parallel GitHub + Mock Workspace Provisioning & Idempotency, and Record Exit & Access Revocation) and export PNGs (`03A`–`03D`).
- [x] Create **`04_Database_ERD.drawio`** matching all 9 tables in `supabase/migrations/20261208100500_init_lifecycle_hub_schema.sql` + `20261216120000_add_employee_is_manager.sql` and export `04_Database_ERD.png`.
- [x] Create **`05_System_Flowchart.drawio`** (ISO 5807 Sprint 1 end-to-end event-driven system flowchart) and export `05_System_Flowchart.png`.

### Sprint 1 Documentation & PO Sign-Off (Target: 12–19 Dec 2026)
- [ ] Format all 17 Sprint 1 stories (`US-01` – `US-17`) into the 12-row User Story Specification Table format (Slide 11 of `Acceptance-Criteria.pdf`).
- [ ] Verify built Sprint 1 features (`US-01` – `US-17`) against Acceptance Criteria after QA pass and mark `ACCEPTED` in `team/PROJECT_STATUS.md`.

---

## 3. Sprint 2 BA Deliverables (After 21 Dec 2026)
- [ ] Wireframes for Dynamic Access Mapping Rules UI, Retry/Replay & Drift Discrepancy views, Mock Payroll Profile view, Security Audit view, Manager view, and Employee view.
- [ ] Slide-11 User Story Specification Tables for Sprint 2 stories (`US-18` – `US-47`).
- [ ] Final Solution Report sections: Problem Statement, Aim/Objectives, Elicitation Evidences, Design Diagrams, and Change Management Appendix.

---

## 4. BA Activity Log
- **`2026-12-08`:** Initialized `team/ba/` workspace, synced 47-story SMART spec, frozen data/rule contracts, and initial Use Case & Swimlane Activity `.drawio` files.
- **`2026-12-10`** — Proposed keeping the role-scoped workspaces, using violet for primary actions and lavender for selection, keeping Record exit on the full employee record, and showing request dispatch beside the latest observed access in IT. Prioritized accurate per-platform progress in HR and an explicit Not observed state in IT. Reviewed the desktop and mobile concept using sample records. [Craxe design reference](https://www.craxe.org/index.html)
- **`2026-12-14`** — Created interactive Surge Global Sprint 1 clickable HTML mockup (`team/ba/mockups/surge-lifecycle-hub-mockup.html`) covering all 4 Sprint 1 UI wireframe groups (`US-01`–`US-17`) with hybrid Surge branding (Obsidian Dark Crimson Glass auth matching `LoginScreen.jsx` + Light Editorial HR/IT workspaces aligned with `surge-scenario-04.pdf`), interactive hire/exit/idempotency flows, and a built-in Surge Design Tokens specification drawer.
- **`2026-12-21` (Codex)** — Checked the story map against Surge Global Scenario 04 and verified all 47 story IDs, statements, dependencies, and planned QA references against the master backlog.
- **`2026-12-22`** — Finalized and exported the complete Sprint 1 design diagram suite (`.drawio` + high-DPI `.png` in `team/ba/diagrams/` and `Project Management/UML_Diagrams/`): Full-System Use Case Diagram (`01`), 4 Sprint 1 Core Activity Diagrams (`02A`–`02D`), 4 Sprint 1 Core Sequence Diagrams (`03A`–`03D`), 9-Table PostgreSQL 17 Crow's-Foot ERD (`04`), and ISO 5807 Sprint 1 System Flowchart (`05`).
