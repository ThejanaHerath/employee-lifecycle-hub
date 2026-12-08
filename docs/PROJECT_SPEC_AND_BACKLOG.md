# Finalized Project Plan, Granular Product Backlog & User Stories

**University of Staffordshire · `COMP50074` Professional Practice and Project Management**  
**Client & Scenario** — Surge Global · *Scenario 04: Event-Driven Employee Lifecycle Hub*  
**Sprint 1 Submission Due** — **Monday, 21 December 2026** (Sri Lanka local date)  
**Architecture Stack** — React (JavaScript / Vite) on Netlify · Python FastAPI + Async Outbox Worker · Supabase PostgreSQL & Supabase Auth  

### Team Members and Agile Roles

| Student | CB Number | Agile Role |
| :--- | :---: | :--- |
| **Thejana Herath** | `CB017303` | **Developer** |
| **Pasindu Yatiwella** | `CB018860` | **Business Analyst (BA)** |
| **Sathushka Weerakoon** | `CB017304` | **Quality Assurance (QA)** |
| **Janith Sathsara** | `CB016392` | **Scrum Master (SM)** |

Every selected story has a build owner (**Thejana — Developer**), a requirements/AC owner (**Pasindu — BA**), a test verification owner (**Sathushka — QA**), and sprint tracking oversight (**Janith — Scrum Master**).

---

## 1. Project Scope & Objectives

Manual updates across work tools and payroll delay onboarding, cause permission drift, and produce inconsistent employee records. Former staff can retain access after leaving, and cross-platform provisioning failures are hard to trace. The hub stores the authoritative employee record, atomically publishes versioned lifecycle events, and dispatches connectors to act on those events automatically. The team will deliver a working web application integrating **two real cloud APIs (GitHub Organization and Jira Cloud)** alongside a **Mock Workspace** service and a separate **Mock Payroll** service.

| Project Objective | Deliverable and Evidence |
| :--- | :--- |
| **1. Centralize employee records & process lifecycle events** | HR searches the employee directory and records hires, job-role changes, manager changes, team moves, leave starts, and exits. Each valid change atomically commits its versioned lifecycle event alongside the employee update. Automated and manual tests verify duplicate suppression (idempotency) and out-of-order / stale-event handling. |
| **2. Synchronize access across real & mock platforms** | A reusable `BaseConnector` adapter demonstrates live access grant, update, and revocation against a **Real GitHub Organization** (Sprint 1), a **Mock Workspace** (Sprint 1), and **Real Jira Cloud User Groups** via REST API v3 (Sprint 2). Sprint 2 also pilots authenticated inbound webhook/platform observations with field-ownership drift detection. |
| **3. Demonstrate integration with Mock Payroll** | An `employee.hired` event creates an active profile in **Mock Payroll**; an `employee.exited` event updates that profile to `EXITED` using synthetic employee identifiers, effective dates, and event references. The Payroll Administrator inspects mock payroll profiles and synchronization outcomes. |
| **4. Monitor integrations & recover from failures** | IT Administrators inspect per-event, per-connector delivery outcomes, perform targeted retries on failed actions, and safely replay selected events. Security & Audit staff query chronological access changes and inspect immutable audit entries. |
| **5. Protect employee & integration data (OWASP Top 10:2025)** | Role-scoped sign-in and sign-out, secure **Forgot password?** recovery and **Change password** flows, strict server-side RBAC and record-ownership checks across all 6 roles, Pydantic input validation, sanitized delivery logs, and environment-protected API secrets. |

> [!IMPORTANT]
> **Formal Scope Change Record (For Solution Report Change Management Appendix):**
> * **Payroll Scope Refinement:** The originally submitted draft proposed in-hub monthly salary calculations, deductions, pay runs, and payslip generation. Following scenario realignment against `surge-scenario-04.pdf`, payroll is scoped as an event-driven **Mock Payroll Connector** (synchronizing hire and exit profile states and exposing read-only verification views for the Payroll Administrator).
> * **Hybrid Real + Mock Connector Architecture:** Sprint 1 commits **Real GitHub Organization API** (using a dedicated GitHub Education test organization) alongside **Mock Workspace** (for deterministic fault simulation). Sprint 2 commits **Real Jira Cloud REST API v3** targeting **Jira Users & Groups** (`POST` / `DELETE /rest/api/3/group/user`, accounting for Jira Cloud Free's group-based permission model rather than custom project roles) alongside **Mock Payroll**.
> * **Platform Credentials Boundary:** The hub manages its own login passwords (via Supabase Auth) and surfaces verified HTTPS self-service password-management links for eligible external accounts in the Employee portal, while external identity/SaaS providers own their respective credentials.

---

## 2. End Users and Personas (All 6 Roles)

| Persona and Role | Bio & Frustration | Core Need | How the Hub Helps |
| :--- | :--- | :--- | :--- |
| **Nadeesha Perera**<br>*HR Officer* | Coordinates onboarding, internal moves, and exits; spreadsheets and manual IT tickets obscure setup progress. | Find the right employee, record a lifecycle change once, and verify whether downstream setup succeeded. | Searches and opens employee records, submits validated lifecycle transitions, and checks per-platform onboarding progress. |
| **Kavindu Silva**<br>*IT / Platform Admin* | Manages GitHub, Jira, and workspace access; scattered SaaS logs hide which actions succeeded or failed during outages. | Configure access mapping rules, diagnose failed deliveries quickly, and recover safely without creating duplicates. | Manages role/team mappings across Real GitHub, Real Jira, and Mock Workspace, inspects deliveries, and runs targeted retry or replay. |
| **Dilani Fernando**<br>*Security & Audit Officer* | Runs compliance reviews; ex-staff accounts linger in repos/tools with no unified timestamp trail. | Trace who held access to which platform, when it changed, and which actor or event triggered it. | Queries an employee's chronological access history and inspects immutable, timestamped audit entries. |
| **Roshan Jayawardena**<br>*Department Manager* | Leads an engineering team; new hires and transfers lose time waiting on missing GitHub teams or Jira groups. | Confirm whether current direct reports have the platform access their roles require. | Lists active direct reports dynamically and inspects the managed platform grants of any report. |
| **Amaya Bandara**<br>*Employee* | Newly onboarded engineer moving across teams; lacks visibility into provisioned accounts and credential management links. | Verify her own employment details, see active tool accounts, and know where to manage external passwords. | Views her own profile, sees confirmed GitHub/Jira/Workspace grants, and opens trusted provider password-management links. |
| **Chaminda Rajapakse**<br>*Payroll Administrator* | Maintains payroll eligibility; delayed exit notices risk payroll errors and unauthorized staff must not view payroll records. | Verify that hires and exits synchronized accurately to Mock Payroll within an isolated role view. | Opens role-restricted Mock Payroll profiles and checks the latest payroll synchronization status per employee. |

---

## 3. Backlog Refinement Record

1. **Baseline Draft Assessment:** The initially submitted project plan contained **17 coarse stories (94 draft points)** where **only 2 stories (10 points: Sign-in and Hire save)** were scheduled in Sprint 1, leaving **15 stories (84 points)** unassigned/deferred to Sprint 2 with zero Sprint 1 connector execution.
2. **Granular Single-Responsibility Decomposition:** Each workflow has been decomposed into **47 atomic, sequentially numbered micro-stories (`US-01` to `US-47`)** where every row specifies a single actor and a single testable capability. Atomic event persistence, RBAC denials, idempotency, and error handling are enforced directly in each story's acceptance criteria.
3. **Lecturer Feedback Integration (8 December 2026):** Added **Forgot password?** request (`US-03`), one-time email **Password reset completion** (`US-04`), and authenticated **Change password** (`US-05`) to the Sprint 1 login flow, plus external platform **Manage password** self-service links (`US-42`) in Sprint 2.
4. **Balanced Two-Sprint Capacity Split:**
   * **Sprint 1 (`US-01` – `US-17`):** **17 stories · `40` draft points** — Complete end-to-end slice covering Auth & Password flows, HR Hire + Directory + Record View + Exit, **Real GitHub Organization** grant & revocation, **Mock Workspace** grant & revocation, Idempotency, and IT/HR Delivery Monitoring.
   * **Sprint 2 (`US-18` – `US-44` core + `US-45` – `US-47` stretch):** **27 core stories (`50` draft points) + 3 capacity-permitting stories (`4` draft points)** — Remaining HR transitions (Role, Manager, Team, Leave), Dynamic Mapping Rules, Out-of-Order/Stale Supersedence, **Real Jira Cloud Groups** integration, **Mock Payroll** integration, Retry & Replay, Inbound Webhook Drift checks, Security Audit views, and Employee/Manager portals.

---

## 4. Ordered Master Product Backlog (`US-01` – `US-47`)

*(Total: **40 pts** in Sprint 1 · **50 core pts** + **4 stretch pts** in Sprint 2 = **94 draft points** across **47 micro-stories**.)*

| Rank | ID | User Story | Sprint | Pts | Dependencies |
| ---: | :---: | :--- | :---: | ---: | :--- |
| 1 | `US-01` | As a hub user, I want to sign in with my assigned role so I can open authorized features. | **1** | 2 | — |
| 2 | `US-02` | As a hub user, I want to sign out of my session so someone using my device cannot access my account. | **1** | 1 | `US-01` |
| 3 | `US-03` | As a hub user, I want to request a password reset from the login page so I can recover my account when I forget my password. | **1** | 2 | `US-01` |
| 4 | `US-04` | As a hub user, I want to reset my hub password using my emailed link so I can sign in again. | **1** | 3 | `US-03` |
| 5 | `US-05` | As a hub user, I want to change my hub password so I can replace my current credentials securely. | **1** | 2 | `US-01` |
| 6 | `US-06` | As an HR officer, I want to register a new hire so the employee has one authoritative record and an atomic `employee.hired` event. | **1** | 5 | `US-01` |
| 7 | `US-07` | As an HR officer, I want to search and list employees in the directory so I can locate the right record before acting. | **1** | 2 | `US-06` |
| 8 | `US-08` | As an HR officer, I want to open an employee's record so I can verify current employment details and lifecycle state. | **1** | 1 | `US-07` |
| 9 | `US-09` | As an HR officer, I want to record an employee exit so the employee's record reflects their departure and emits `employee.exited`. | **1** | 2 | `US-08` |
| 10 | `US-10` | As an IT admin, I want to view the configured connectors so I can see which real and mock destinations are active. | **1** | 1 | `US-01` |
| 11 | `US-11` | As an IT admin, I want the Mock Workspace connector to grant mapped workspace access after a hire so the new employee gets day-one workspace access. | **1** | 3 | `US-06`, `US-10` |
| 12 | `US-12` | As an IT admin, I want the **Real GitHub Organization** connector to invite/assign mapped GitHub team access after a hire so the employee receives live repository permissions. | **1** | 5 | `US-06`, `US-10` |
| 13 | `US-13` | As an IT admin, I want the Mock Workspace connector to revoke hub-managed access after an exit so departing staff lose workspace access. | **1** | 2 | `US-09`, `US-11` |
| 14 | `US-14` | As an IT admin, I want the **Real GitHub Organization** connector to remove org/team access (or cancel pending invites) after an exit so former staff lose live GitHub access. | **1** | 3 | `US-09`, `US-12` |
| 15 | `US-15` | As an IT admin, I want redelivered or overlapping events to produce a single effective action so repeated deliveries cannot create duplicate accounts or grants. | **1** | 3 | `US-11`, `US-12` |
| 16 | `US-16` | As an IT admin, I want to inspect per-event connector delivery outcomes and sanitized error messages so I can diagnose synchronization results. | **1** | 2 | `US-11`, `US-12` |
| 17 | `US-17` | As an HR officer, I want to check a hire's per-platform onboarding progress so I know whether GitHub and Workspace setup completed or needs follow-up. | **1** | 1 | `US-08`, `US-16` |
| 18 | `US-18` | As an HR officer, I want to record a job-role change so the employee's record updates and emits `employee.role_changed`. | **2** | 2 | `US-08` |
| 19 | `US-19` | As an HR officer, I want to assign a new manager to an employee so the reporting line updates and emits `employee.manager_changed`. | **2** | 1 | `US-08` |
| 20 | `US-20` | As an HR officer, I want to record a team move so the employee is associated with their new team and emits `employee.team_moved`. | **2** | 2 | `US-08` |
| 21 | `US-21` | As an HR officer, I want to record the start of leave so the employee's leave status has an effective date and emits `employee.leave_started`. | **2** | 1 | `US-08` |
| 22 | `US-22` | As an IT admin, I want to create an access mapping rule so a job role or team maps to target GitHub teams, Jira groups, and Mock Workspace grants. | **2** | 2 | `US-10` |
| 23 | `US-23` | As an IT admin, I want to edit an existing access mapping rule so future events apply the revised access policy. | **2** | 1 | `US-22` |
| 24 | `US-24` | As an IT admin, I want out-of-order and stale deliveries to respect current employee state and sequence versions so delayed events cannot apply obsolete access or reactivate exited staff. | **2** | 3 | `US-15`, `US-09` |
| 25 | `US-25` | As an IT admin, I want Real GitHub and Mock Workspace to reconcile access after a job-role change so new grants are added and obsolete role grants are removed. | **2** | 3 | `US-18`, `US-22`, `US-24` |
| 26 | `US-26` | As an IT admin, I want Real GitHub and Mock Workspace to reconcile access after a team move so managed grants match the employee's new team. | **2** | 2 | `US-20`, `US-22`, `US-24` |
| 27 | `US-27` | As an IT admin, I want the **Real Jira Cloud** connector to provision user group access via REST API v3 after a hire so new staff join mapped Jira groups. | **2** | 4 | `US-06`, `US-22` |
| 28 | `US-28` | As an IT admin, I want the **Real Jira Cloud** connector to reconcile Jira group memberships after a role change or team move. | **2** | 2 | `US-27`, `US-18`, `US-20` |
| 29 | `US-29` | As an IT admin, I want the **Real Jira Cloud** connector to remove managed Jira group memberships after an exit so former staff lose Jira group access. | **2** | 2 | `US-27`, `US-09`, `US-24` |
| 30 | `US-30` | As a payroll administrator, I want a hire event to create an active profile in **Mock Payroll** so new staff appear in the payroll sandbox. | **2** | 3 | `US-06`, `US-15` |
| 31 | `US-31` | As a payroll administrator, I want an exit event to mark the **Mock Payroll** profile as exited so the payroll sandbox reflects departure accurately. | **2** | 2 | `US-30`, `US-09`, `US-24` |
| 32 | `US-32` | As a payroll administrator, I want to open one Mock Payroll profile so I can verify its simulated employment status and effective dates. | **2** | 1 | `US-30`, `US-31` |
| 33 | `US-33` | As a payroll administrator, I want to check the Mock Payroll synchronization outcome for an employee so I can spot missing or failed updates. | **2** | 1 | `US-30`, `US-16` |
| 34 | `US-34` | As an IT admin, I want to retry one failed connector delivery so I can recover an affected platform action after an outage. | **2** | 3 | `US-15`, `US-16`, `US-24` |
| 35 | `US-35` | As an IT admin, I want to replay one lifecycle event safely against current employee state so past events can be re-evaluated without reactivating exited staff. | **2** | 2 | `US-16`, `US-24`, `US-34` |
| 36 | `US-36` | As an IT admin, I want the hub to receive authenticated inbound webhook/access observations (GitHub webhook / Mock Workspace) and enforce field-ownership rules. | **2** | 3 | `US-16`, `US-24` |
| 37 | `US-37` | As an IT admin, I want to inspect a reported access discrepancy (drift) so I can compare desired vs. observed platform membership. | **2** | 1 | `US-36` |
| 38 | `US-38` | As a security auditor, I want to look up an employee's chronological access history across platforms so I can verify when grants and revocations occurred. | **2** | 2 | `US-16`, `US-14`, `US-29` |
| 39 | `US-39` | As a security auditor, I want to inspect one immutable audit entry so I can trace the timestamp, actor/service, event, platform, action, and outcome. | **2** | 1 | `US-38` |
| 40 | `US-40` | As an employee, I want to view my own employee profile so I can verify my recorded work details. | **2** | 1 | `US-01`, `US-06` |
| 41 | `US-41` | As an employee, I want to view my own assigned platform access across GitHub, Jira, and Workspace so I know which tools are active for me. | **2** | 1 | `US-40`, `US-16` |
| 42 | `US-42` | As an employee, I want to open the external password-management page for an eligible assigned account so I can manage credentials through the provider that owns them. | **2** | 2 | `US-41` |
| 43 | `US-43` | As a department manager, I want to list my current direct reports so I can see the staff in my reporting line. | **2** | 1 | `US-01`, `US-19` |
| 44 | `US-44` | As a department manager, I want to view the assigned platform access of a selected direct report so I can confirm their tool readiness. | **2** | 1 | `US-43`, `US-16` |
| 45 | `US-45` | As an IT admin, I want transient connector failures (including simulated mock `503` outages) retried automatically up to a configured limit. | *2 (Stretch)* | 2 | `US-34` |
| 46 | `US-46` | As an IT admin, I want to pause a selected connector so I can suspend outbound actions to a platform during maintenance or investigation. | *2 (Stretch)* | 1 | `US-10`, `US-16` |
| 47 | `US-47` | As an IT admin, I want to resume a paused connector so queued deliveries reconcile safely against current employee state. | *2 (Stretch)* | 1 | `US-46`, `US-24` |

### Persona Coverage Matrix (All 47 Stories Mapped)

* **Shared Authentication & Credential Stories (All 6 Personas):** `US-01`, `US-02`, `US-03`, `US-04`, `US-05` (exercised with role-specific synthetic accounts and server-side authorization checks).

| Persona | Distinct Workflows Covered | Story IDs |
| :--- | :--- | :--- |
| **HR Officer** | Register hire, search directory, open employee record, record exit, check onboarding setup progress, and record role, manager, team, and leave changes | `US-06`, `US-07`, `US-08`, `US-09`, `US-17`, `US-18`, `US-19`, `US-20`, `US-21` |
| **IT / Platform Admin** | View connectors, grant & revoke access in **Real GitHub Org**, **Real Jira Cloud Groups**, and **Mock Workspace**, enforce idempotency & out-of-order rules, manage mapping rules, inspect deliveries, retry & replay, process inbound webhook drift, and auto-retry/pause/resume | `US-10`, `US-11`, `US-12`, `US-13`, `US-14`, `US-15`, `US-16`, `US-22`, `US-23`, `US-24`, `US-25`, `US-26`, `US-27`, `US-28`, `US-29`, `US-34`, `US-35`, `US-36`, `US-37`, `US-45`, `US-46`, `US-47` |
| **Payroll Administrator** | Create Mock Payroll profile on hire, mark profile exited on departure, inspect mock payroll profile, and verify payroll sync status | `US-30`, `US-31`, `US-32`, `US-33` |
| **Security & Audit Officer** | Query chronological employee access history and inspect immutable audit entry details | `US-38`, `US-39` |
| **Employee** | View own profile, inspect own active GitHub/Jira/Workspace grants, and open external provider password-management links | `US-40`, `US-41`, `US-42` |
| **Department Manager** | List active direct reports and inspect managed platform access of a selected report | `US-43`, `US-44` |

---

## 5. Sprint 1 Backlog and Acceptance Tests (`US-01` – `US-17` · 40 Draft Points)

**Submission Due:** **Monday, 21 December 2026**  
**Sprint 1 Goal:**  
*“Demonstrate secure role-scoped hub authentication—including password reset and password change—followed by HR registering, viewing, and offboarding an employee, atomic lifecycle event creation, idempotent access provisioning and revocation across a Real GitHub Organization and a Mock Workspace, and delivery outcome visibility for IT and HR.”*

**Implementation Notes:**
* Leverage **Supabase Auth** + FastAPI JWT role verification for `US-01` through `US-05` (showing **Forgot password?** and **Change password** directly on the login view and capturing reset emails via Supabase/Inbucket or a test mailbox without logging raw tokens or passwords).
* Use a dedicated **GitHub Education test organization** with seeded teams (e.g., `engineering`, `qa`, `product`) for `US-12` and `US-14`, paired with the built-in **Mock Workspace** sandbox for `US-11` and `US-13`.

| ID | SMART Acceptance Criteria | Planned QA Evidence |
| :---: | :--- | :--- |
| `US-01` | Valid work credentials establish a role-scoped JWT session and open authorized views. Invalid credentials display a generic error without user enumeration. Server denies unauthenticated API requests with HTTP `401`. | `TC-AUTH-01` to `03` · valid sign-in, invalid credentials, unauthenticated `401` |
| `US-02` | Signing out clears/invalidates the active session; any subsequent protected request using the ended session is rejected. | `TC-AUTH-04` · post-logout protected access denied |
| `US-03` | Clicking **Forgot password?** opens a work-email recovery form. Validly formatted submissions return the identical confirmation message for registered and unregistered emails, apply rate limiting, and dispatch a reset link to eligible test accounts. | `TC-AUTH-05` to `07` · reset request, identical response check, throttling |
| `US-04` | A valid reset link is bound to its target account, single-use, and time-limited. Submitting a compliant new password invalidates the link and prior sessions, redirects to sign-in, accepts the new password, and rejects the old password. | `TC-AUTH-08` to `11` · successful reset, expired/reused link rejection, old password rejected |
| `US-05` | Selecting **Change password** from login routes signed-out users through sign-in first, then verifies active session + current password before saving a compliant new password. Old password stops working immediately. | `TC-AUTH-12` to `15` · login-entry flow, valid change, wrong current password, unauthenticated denial |
| `US-06` | Valid HR hire submission commits **one** `Employee` record (with optional `github_username`, `sequence_version = 1`) and **one** `employee.hired` event (`event_id` UUID, UTC timestamp, `schema_version = "1.0"`) in one database transaction. Missing/invalid fields, duplicate `work_email`, simulated event failure, or non-HR callers (`403`) write zero records. | `TC-HR-01` to `05` · valid atomic hire, duplicate email `409`, field validation, rollback, non-HR `403` |
| `US-07` | HR can list and search employees by name or work email; non-HR roles attempting to open the HR management directory receive HTTP `403`. | `TC-HR-06` to `07` · directory search match and non-HR `403` |
| `US-08` | Selecting an employee displays authoritative employment fields (`employee_id`, name, email, `github_username`, role, department, manager, status, `sequence_version`) to authorized HR staff. | `TC-HR-08` · open employee detail view |
| `US-09` | Recording an exit on an active employee atomically updates `status = "EXITED"` with effective date, increments `sequence_version`, and commits one `employee.exited` event. Duplicate exit requests on an already-exited employee emit zero additional events. | `TC-HR-09` to `10` · valid atomic exit and duplicate-exit rejection |
| `US-10` | Authorized IT Admin sees all registered connectors (`Real GitHub Org`, `Mock Workspace`, plus upcoming connectors), their target type, and active/disabled status. | `TC-CFG-01` · view connector registry and RBAC check |
| `US-11` | Outbox worker processes a committed `employee.hired` event against seeded role mappings; Mock Workspace creates one active account and mapped workspace grant linked to the hire `event_id`. | `TC-CON-01` · hire provisions Mock Workspace grant |
| `US-12` | Outbox worker calls **GitHub REST API** for `employee.hired` using configured test org credentials, creating a team invitation/membership for `github_username` (or email) and recording pending/confirmed status linked to `event_id`. | `TC-GH-01` to `02` · live GitHub org team invite/membership & missing-username handling |
| `US-13` | Processing `employee.exited` revokes all hub-managed Mock Workspace grants and marks the mock account deactivated. | `TC-CON-02` · exit revokes Mock Workspace access |
| `US-14` | Processing `employee.exited` calls **GitHub REST API** (`DELETE /orgs/{org}/members/{username}` or cancel pending invitation) so test org access is revoked and recorded as `REVOKED`. | `TC-GH-03` · live GitHub org membership/invitation revocation on exit |
| `US-15` | Delivering the same `(connector, event_id)` twice—including concurrent/overlapping attempts—executes at most one external provisioning action, leaving exactly one account and one grant per platform while keeping failed attempts retryable. | `TC-IDEM-01` to `02` · duplicate and concurrent delivery suppression on GitHub & Mock Workspace |
| `US-16` | IT Admin delivery inspector displays `event_id`, event type, connector destination, action, HTTP/status outcome, timestamp, and sanitized failure reason, distinguishing request dispatch status from observed platform access. | `TC-MON-01` to `02` · inspect successful and failed connector deliveries |
| `US-17` | HR's employee record view displays a role-appropriate onboarding/offboarding sync summary (`PENDING`, `COMPLETE`, `FAILED`) per configured platform without exposing raw secrets or admin stack traces. | `TC-MON-03` · HR onboarding progress badge verification |

**Sprint 1 Review Demonstration Script (21 December 2026):**
1. Start on the login screen showing **Forgot password?** and **Change password**; complete one password reset via test inbox and one authenticated password change.
2. Sign in as HR (`Nadeesha`), register a synthetic engineer with a test GitHub username, locate them in the HR Directory, and open their record showing `employee.hired` (`seq=1`).
3. Switch to **GitHub Organization UI** and **Mock Workspace UI** + IT Admin view (`Kavindu`) to show live GitHub team invitation/membership and Mock Workspace grant succeeding.
4. Trigger a duplicate delivery of the same `employee.hired` event and verify account/grant counts remain `1` (`DUPLICATE_IGNORED` / idempotent no-op).
5. Return to HR, record the employee's **Exit**, and show live GitHub Organization revocation + Mock Workspace deactivation (`employee.exited`, `seq=2`), along with QA evidence of non-HR `403` checks.

---

## 6. Sprint 2 Backlog and Acceptance Tests (`US-18` – `US-47` · 50 Core + 4 Stretch Points)

**Review Milestone:** Week 13 Sprint 2 Review  
**Sprint 2 Goal:**  
*“Expand lifecycle coverage to role, manager, team, and leave transitions with dynamic mapping rules; integrate Real Jira Cloud User Groups and Mock Payroll; enforce out-of-order and stale-event protection; demonstrate retry, replay, and inbound webhook drift detection; and complete dedicated views for Security Audit, Payroll Admin, Managers, and Employees.”*

| ID | SMART Acceptance Criteria | Planned QA Evidence |
| :---: | :--- | :--- |
| `US-18` | Valid job-role change updates `employee.role`, increments `sequence_version`, and atomically commits one `employee.role_changed` event (`old_role`, `new_role`). Exited employees and unchanged roles are rejected (`400`). | `TC-LC-01` to `02` · valid role change and exited/no-op guard |
| `US-19` | Assigning a new manager atomically updates `manager_id`, increments `sequence_version`, and commits `employee.manager_changed`; Manager views immediately reflect the updated reporting line. | `TC-LC-03` · manager reassignment event & reporting update |
| `US-20` | Valid team move atomically updates `department`/`team`, increments `sequence_version`, and commits `employee.team_moved` (`old_team`, `new_team`). | `TC-LC-04` · atomic team move event |
| `US-21` | Recording leave start atomically updates leave status + effective date, increments `sequence_version`, and commits `employee.leave_started` routed only to subscribed connectors. | `TC-LC-05` · leave event persisted & routed by subscription |
| `US-22` | IT Admin saves a valid mapping linking a role or team to target GitHub team slug, Jira group name, and/or Mock Workspace grant; invalid payloads return `400` and non-IT roles receive `403`. | `TC-CFG-02` to `03` · create mapping rule & RBAC check |
| `US-23` | Editing an existing rule updates future connector evaluations without corrupting historical audit logs. | `TC-CFG-04` · edit mapping & verify on subsequent event |
| `US-24` | Connectors compare event `sequence_version` and current employee state: `role_changed` arriving before `hired` converges on current desired grants without failing; sequence gaps from unrelated events do not block valid actions; any delayed `hired`/`role_changed` arriving after `exited` is marked `SUPERSEDED` with zero grants created. | `TC-ORDER-01` to `03` · role-before-hire, unrelated gap, and stale hire after exit |
| `US-25` | `employee.role_changed` adds newly mapped GitHub team / Mock Workspace grants and removes obsolete hub-managed role grants. | `TC-CON-03` · role reconciliation across Real GitHub & Mock Workspace |
| `US-26` | `employee.team_moved` adds newly mapped team grants and removes obsolete hub-managed team grants across Real GitHub & Mock Workspace. | `TC-CON-04` · team reconciliation across Real GitHub & Mock Workspace |
| `US-27` | **Real Jira Cloud** connector processes `employee.hired` via Jira Cloud REST API v3, ensuring the user exists/is invited on the Free test site and adding them to mapped **Jira Groups** (`POST /rest/api/3/group/user`) idempotently. | `TC-JIRA-01` to `02` · live Jira Cloud group assignment & repeat-delivery check |
| `US-28` | **Real Jira Cloud** connector reconciles Jira Group memberships (`POST` new group / `DELETE` obsolete hub-managed group) on `employee.role_changed` and `employee.team_moved`. | `TC-JIRA-03` · live Jira group swap on role/team change |
| `US-29` | **Real Jira Cloud** connector removes all hub-managed Jira Group memberships (`DELETE /rest/api/3/group/user`) on `employee.exited`, preserving test-site seat limits and blocking stale re-adds. | `TC-JIRA-04` · live Jira group revocation on exit |
| `US-30` | **Mock Payroll** connector processes `employee.hired`, sending synthetic employee ref, hire date, and `event_id` to create exactly one `ACTIVE` mock payroll profile (idempotent on redelivery). | `TC-MPAY-01` to `02` · create Mock Payroll profile & duplicate hire check |
| `US-31` | **Mock Payroll** connector processes `employee.exited` with effective exit date, setting the mock profile to `EXITED`; exited state takes precedence over delayed or replayed hires. | `TC-MPAY-03` to `04` · Mock Payroll exit sync & stale-hire precedence |
| `US-32` | Authorized `PAYROLL_ADMIN` views a selected Mock Payroll profile (synthetic employee ref, simulated status, effective dates); non-payroll roles receive HTTP `403`. | `TC-MPAY-05` · view mock profile & `403` payroll RBAC isolation |
| `US-33` | Authorized `PAYROLL_ADMIN` views latest Mock Payroll delivery state, timestamp, and sanitized sync summary per employee (including pending/failed states). | `TC-MPAY-06` · inspect pending, succeeded, and failed payroll sync |
| `US-34` | Targeted **Retry** re-attempts only the selected failed connector delivery under its operation identity (leaving succeeded sibling connectors untouched) and checks observed external state before re-applying. | `TC-REC-01` to `02` · targeted single-connector retry & already-applied check |
| `US-35` | **Replay** records a new evaluation of a selected historical event against current employee state and rules; replaying a hire after exit records `SUPERSEDED` and creates zero active grants/profiles. | `TC-REC-03` · safe event replay & post-exit replay protection |
| `US-36` | Authenticated inbound webhook/observation (signed GitHub Org webhook or authenticated Mock Workspace event) updates platform-owned observed membership, rejects unauthenticated requests (`401`), blocks external edits to HR-owned fields, and logs an ownership audit entry. | `TC-IN-01` to `03` · valid signed webhook, HR-field rejection, unauthenticated denial |
| `US-37` | IT Admin discrepancy view lists detected permission drift showing employee, platform, desired membership, observed membership, and triggering inbound event. | `TC-IN-04` · inspect desired vs. observed drift alert |
| `US-38` | Authorized `AUDITOR` queries an employee's chronological access history across GitHub, Jira, Mock Workspace, and Mock Payroll in read-only mode. | `TC-AUD-01` · chronological cross-platform access query |
| `US-39` | Audit detail displays timestamp, actor/service, employee, event, platform, action, and outcome; API rejects any `PUT`/`PATCH`/`DELETE` mutation on audit records (`403`/`405`). | `TC-AUD-02` · trace audit entry & verify immutability |
| `US-40` | Signed-in `EMPLOYEE` views their own employee profile; requests for another employee's ID return HTTP `403`. | `TC-VIS-01` · employee own-profile access & cross-record `403` |
| `US-41` | Signed-in `EMPLOYEE` views only their own assigned GitHub, Jira, and Workspace access grants with confirmed status indicators. | `TC-VIS-02` · employee own-grants view & cross-record `403` |
| `US-42` | Active employee accounts with verified self-service providers display **Manage password**, resolving server-side to trusted HTTPS URLs (GitHub account security URL or labelled mock SSO help page); sync-only records (Mock Payroll) show no password button. | `TC-VIS-03` to `05` · verified provider URL, mock help page, sync-only omission |
| `US-43` | Signed-in `MANAGER` lists employees currently reporting to them, updating dynamically after `US-19` manager changes. | `TC-VIS-06` · direct reports list & dynamic manager transfer |
| `US-44` | Signed-in `MANAGER` views platform grants for a direct report; querying an employee outside their reporting line returns HTTP `403`. | `TC-VIS-07` · direct report access view & out-of-team `403` |
| `US-45` | *(Stretch)* Simulated transient failure (e.g., Mock Workspace `503` toggle) schedules automatic backoff retries up to max attempts before marking permanent `FAILED`, logging each attempt. | `TC-REC-04` · auto-retry backoff & max-attempt exhaustion |
| `US-46` | *(Stretch)* IT Admin pauses one connector; new deliveries to that connector enter a visible `PAUSED` queue while other connectors run normally. | `TC-CFG-05` · pause connector & verify queued state |
| `US-47` | *(Stretch)* Resuming a paused connector evaluates queued deliveries against current employee state, applying active grants and marking stale ones `SUPERSEDED`. | `TC-CFG-06` · resume connector with current & stale items |
