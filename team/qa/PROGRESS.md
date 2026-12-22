# Quality Assurance (QA) Progress Tracker (`team/qa/PROGRESS.md`)

- **Owner:** **Pasindu Yatiwella** (`CB018860`) — **Quality Assurance (QA) Engineer**
- **Last Updated:** `2026-12-22`

> **Workflow with Developer & Codex:** Check `team/developer/PROGRESS.md` Section 4 to see which modules are `READY_FOR_QA`. As you run tests below, update `Status` (`TODO` -> `DRAFTED` -> `PASS` / `FAIL`). Log any failures in [`BUGS_AND_DEFECTS.md`](./BUGS_AND_DEFECTS.md) with status `OPEN` so Thejana/Codex can fix them automatically.

---

## 1. Completed So Far (`DONE`)
- [x] Mapped planned QA test case IDs (`TC-AUTH`, `TC-HR`, `TC-CFG`, `TC-CON`, `TC-GH`, `TC-IDEM`, `TC-MON`, plus Sprint 2 suites) to all 47 User Stories (`docs/PROJECT_SPEC_AND_BACKLOG.md`).
- [x] Created a screenshot evidence index for the local `test ss` folder: [`EVIDENCE_INDEX.md`](./EVIDENCE_INDEX.md).
- [x] Reviewed testability of Sprint 1 SMART Acceptance Criteria (`US-01` – `US-17`), ensuring negative/OWASP checks (`401`, `403`, `409`, rollback, duplicate suppression) are explicitly covered.

---

## 2. Sprint 1 QA Action Checklist (Due Before 21 Dec 2026)
- [x] **By 9 Dec:** Collect 2–3 test GitHub usernames from teammates and record them in Section 4 below for live GitHub Organization invite/revocation testing.
- [x] **By 12 Dec:** Populate `Template for Mannual Test Case.docx` (`Feature #`, `Feature name`, `Steps`, `Expected outcome`) for all 36 Sprint 1 test cases listed below (Word file populated + Git mirror in [`SPRINT_1_MANUAL_TEST_CASES.md`](./SPRINT_1_MANUAL_TEST_CASES.md)).
- [x] **By 13 Dec (completed 22 Dec):** Set up shared Postman collection (or `pytest` verification suite) covering FastAPI `/docs` endpoints (`200`, `401`, `403`, `409`).
- [ ] **13–18 Dec:** Execute all Sprint 1 Manual & API tests, log defects in `BUGS_AND_DEFECTS.md`, and capture Pass/Fail screenshots.
- [ ] **By 19 Dec:** Re-test bug fixes and deliver final executed test table + defect summary screenshots to Janith (Scrum Master) for `Sprint_1_Documentation_Template(2).docx`.

---

## 3. Sprint 1 Test Case Execution Matrix (`US-01` – `US-17`)

**Final Sprint 1 execution snapshot (`2026-12-22`, developer follow-up):** 36 individual cases tracked — **36 recorded PASS** (combined original scoped live UI/API/integration results and local database/automated results), 0 remaining partial or pending cases in the execution matrix. The full backend suite returned **51 passed, 0 failed, 0 skipped**; TC-HR-01, TC-HR-04 and TC-IDEM-02 now have local PostgreSQL 16.2 execution evidence. TC-HR-03 extra API payload and zero-row assertions also passed. Real GitHub proof remains the previous live QA run; the new local run uses mocked external REST. See [developer verification evidence](../developer/evidence/2026-12-22-sprint-1-verification.md). QA defect closure and PO acceptance are still required; no hosted PostgreSQL 17 retest is claimed.


| Test ID(s) | Story | Test Focus (Happy Path & Negative / Security Checks) | Case Drafted? | Execution Status |
| :--- | :---: | :--- | :---: | :---: |
| `TC-AUTH-01`..`03` | `US-01` | Valid role sign-in, generic invalid-credential message, unauthenticated `401` denial | `[x]` | `PASS` *(Live API + pytest)* |
| `TC-AUTH-04` | `US-02` | Sign-out terminates session; subsequent protected call rejected | `[x]` | `PASS` *(pytest; capture UI shot)* |
| `TC-AUTH-05`..`07` | `US-03` | **Forgot password?** request, identical response for known/unknown emails, rate limiting | `[x]` | `PASS` *(Live `/inbox` 404 + pytest)* |
| `TC-AUTH-08`..`11` | `US-04` | Valid one-time password reset, expired/reused link rejected, old password rejected | `[x]` | `PASS` *(pytest; capture UI shot)* |
| `TC-AUTH-12`..`15` | `US-05` | **Change password** from login, valid update, wrong current password rejected, unauth denied | `[x]` | `PASS` *(Live 401 + pytest)* |
| `TC-HR-01`..`05` | `US-06` | Atomic Hire + `employee.hired` event, duplicate email `409`, field validation, rollback, non-HR `403` | `[x]` | `PASS` *(live UI/API + local DB: TC-HR-01 atomic counts, TC-HR-02 duplicate, TC-HR-03 invalid variants, TC-HR-04 three rollback variants, TC-HR-05 RBAC/no writes)* |
| `TC-HR-06`..`07` | `US-07` | HR directory search by name/email; non-HR role blocked with `403` | `[x]` | `PASS` *(TC-HR-06 name/email search verified in HR UI; TC-HR-07 UI restriction and three IT Admin API requests returned 403)* |
| `TC-HR-08` | `US-08` | Open employee record and verify authoritative fields & `sequence_version` | `[x]` | `PASS` *(Live HR detail UI verified; unknown employee UUID returned HTTP 404)* |
| `TC-HR-09`..`10` | `US-09` | Record employee exit; reject invalid dates and duplicate exits | `[x]` | `PASS (API/UI)` *(HTTP 422 invalid date, valid exit completed, exited UI state, duplicate exit HTTP 409; DB event/audit counts not independently inspected)* |
| `TC-CFG-01` | `US-10` | IT Admin views configured connectors & statuses; non-authorized role check | `[x]` | `PASS` *(IT Admin connector list UI; HR API 403; unauthenticated API 401)* |
| `TC-CON-01` | `US-11` | Commit hire event -> Mock Workspace creates active account & mapped grant | `[x]` | `PASS (UI/API)` *(Active account + workspace:engineering grant; delivery succeeded; HR API 403)* |
| `TC-GH-01`..`02` | `US-12` | Commit hire event -> **Real GitHub Org** team invite/membership created; missing handle handled | `[x]` | `PASS (UI/integration)` *(TC-GH-01 membership accepted in engineering; TC-GH-02 sanitized GitHub 404 with Mock Workspace success)* |
| `TC-CON-02` | `US-13` | Commit exit event -> Mock Workspace revokes hub-managed grants | `[x]` | `PASS (UI/integration)` *(Mock Workspace account deactivated; workspace:engineering revoked; exit delivery succeeded)* |
| `TC-GH-03` | `US-14` | Commit exit event -> **Real GitHub Org** membership / pending invite revoked | `[x]` | `PASS` *(GitHub exit delivery Succeeded / Revoked; `pasindu18-ui` absent from organization Members)* |
| `TC-IDEM-01`..`02` | `US-15` | Redeliver & overlap same hire event -> prevent duplicate processing | `[x]` | `PASS` *(TC-IDEM-01 live duplicate suppression; local parallel workers, per-connector account/grant counts and uncertain-retry/no-repeat checks passed for TC-IDEM-02; external GitHub mocked locally)* |
| `TC-MON-01`..`02` | `US-16` | IT Admin inspects succeeded & failed deliveries (sanitized error, dispatch vs observed state) | `[x]` | `PASS` *(TC-MON-01 event details, dispatch/observed state and HR API 403 verified; TC-MON-02 sanitized failure diagnostic verified)* |
| `TC-MON-03` | `US-17` | HR views per-platform onboarding/offboarding progress badges | `[x]` | `PASS (UI/API)` *(Failed GitHub + Complete Workspace, exited employee offboarding Complete, IT Admin API 403)* |

---

## 4. Sandbox Test Accounts & Identities (Safe Non-Secret Identifiers Only)
*Never paste real passwords or tokens here!*

| Purpose | Identifier / Handle | Notes |
| :--- | :--- | :--- |
| Test GitHub Account #1 | `Pasindu18-ui` | Secondary/student GitHub handle for `TC-GH-01..03` |
| Test GitHub Account #2 | `avinima97-a11y` | Backup GitHub handle for live Sprint 1 Review demo |
| Synthetic Role Emails | `hr@surge-demo.test`, `it@surge-demo.test`, `auditor@surge-demo.test`, `manager@surge-demo.test`, `employee@surge-demo.test`, `payroll@surge-demo.test` | To be seeded in Supabase Auth |

---

## 5. Sprint 2 QA Backlog Preview (After 21 Dec 2026)
- [ ] Manual & automated tests for Extended Lifecycle (`TC-LC-01..05`), Rules (`TC-CFG-02..06`), Out-of-order & `SUPERSEDED` (`TC-ORDER-01..03`), **Real Jira Cloud Groups** (`TC-JIRA-01..04`), **Mock Payroll** (`TC-MPAY-01..06`), Retry/Replay (`TC-REC-01..04`), Inbound Webhooks (`TC-IN-01..04`), Audit Immutability (`TC-AUD-01..02`), and Employee/Manager isolation (`TC-VIS-01..07`).
- [ ] Automated UI E2E test suite (Playwright) + automated API test evidence (`pytest` / Newman) for Final Solution Report.

---

## 6. QA Activity Log
- **`2026-12-08`:** Initialized `team/qa/` workspace and Sprint 1 test execution matrix (`36` planned test cases across `US-01`–`US-17`).
- **`2026-12-15`:** Pre-populated all `36` structured Sprint 1 Manual Test Cases (`TC-AUTH-01`..`TC-MON-03`) into `Project Management/Template for Mannual Test Case.docx` and mirrored them in `team/qa/SPRINT_1_MANUAL_TEST_CASES.md`.
- **`2026-12-15` (QA Kickoff Execution):** Executed automated `pytest -v` (`27 passed, 23 skipped` awaiting Docker Postgres), verified frontend `vite build` (`PASS`), ran live FastAPI + Supabase security checks (`TC-AUTH-02`, `TC-AUTH-03`, `TC-AUTH-05`, `TC-AUTH-15` all `PASS`), verified live `surge-lifecycle-sandbox` GitHub Org API (`HTTP 200`, teams `['engineering', 'product', 'qa']`, `X-GitHub-Api-Version: 2026-03-10` accepted), verified live `TC-MON-02` sanitized error output, and logged `BUG-001` (`VERIFIED_CLOSED`), `BUG-002` (`OPEN`), and `BUG-003` (`OPEN`) in `BUGS_AND_DEFECTS.md`. Blocked on 2 real test GitHub handles (`TC-GH-01..03`) and Docker Desktop start for full `50/50` Postgres pytest evidence.
- **`2026-12-17`:** Recorded test GitHub handles (`Pasindu18-ui`, `avinima97-a11y`) in Section 4, unblocking `TC-GH-01..03` (`US-12` & `US-14`) for live `surge-lifecycle-sandbox` testing.
- **`2026-12-22`:** Reconciled previously executed hire tests in the master suite. `TC-HR-01` recorded as PARTIAL PASS: live UI hire creation and Active / Seq v1 details verified; atomic lifecycle-event, outbox and audit row counts not independently checked. `TC-HR-03` recorded as PASS (UI validation): required-field and invalid-email browser validation previously verified; API payload variants and database zero-row assertions not executed.
- **`2026-12-22`:** Executed `TC-MON-03` on the live deployment. HR detail view showed `QA-GH-002` with GitHub `Failed` and Mock Workspace `Complete`; the exited `QA-GH-001` record showed both offboarding platforms `Complete`. IT Admin-authorized GET `/api/employees/ba4c1644-373a-4f22-a55b-b6e734ee41ce/setup-progress` returned HTTP 403. Recorded TC-MON-03 as PASS (UI/API).
- **`2026-12-22`:** Executed `TC-MON-01` on the live deployment. IT Admin Delivery Inspector showed the `QA-MOCK-001` `employee.exited` delivery with event details, expanded Event JSON v1.0, Request Dispatch `Succeeded`, and Observed Platform Access `Revoked`. HR-authorized `GET /api/deliveries` returned HTTP 403. Recorded TC-MON-01 as PASS (UI/API).
- **`2026-12-22`:** Executed `TC-IDEM-01` on the live deployment for the `QA-GH-001` hire event. IT Admin QA / Demo Mode duplicate simulation displayed `DUPLICATE_IGNORED · 2 duplicate deliveries suppressed.` The same simulation endpoint called with an HR bearer token returned HTTP 403. Database/platform account and grant counts were not independently queried. Recorded TC-IDEM-01 as PASS (UI/API); TC-IDEM-02 remains for concurrent/automated verification.
- **`2026-12-22`:** Executed `TC-GH-03` on the live deployment for `QA GitHub Test Employee` (`QA-GH-001`). After HR recorded exit, Delivery Inspector showed the GitHub Organization exit delivery as Succeeded with observed access Revoked. The `surge-lifecycle-sandbox` organization People search for `pasindu18-ui` returned no matching members. Recorded TC-GH-03 as PASS.
- **`2026-12-22`:** Executed `TC-CON-02` on the live deployment for `QA Mock Workspace Employee` (`QA-MOCK-001`). After HR recorded exit, the Mock Workspace account appeared deactivated and its managed `workspace:engineering` grant was revoked. Delivery Inspector showed the `employee.exited` Mock Workspace delivery as Succeeded with observed access Revoked. Database grant counts were not independently queried. Recorded TC-CON-02 as PASS (UI/integration).
- **`2026-12-22`:** Executed `TC-GH-02` on the live deployment using `QA GitHub Invalid User` (`QA-GH-002`) and nonexistent username `qa-no-such-user-2026`. GitHub Organization delivery failed with HTTP 404 and sanitized message `GitHub could not find the configured organization, team or account.`; the sibling Mock Workspace delivery succeeded and its account was Active. Visible inspector diagnostic contained no raw token or stack trace. Recorded TC-GH-02 as PASS (UI/integration).
- **`2026-12-22`:** Executed `TC-GH-01` on the live deployment using `QA GitHub Test Employee` (`QA-GH-001`) and GitHub username `pasindu18-ui`. The hire delivery succeeded; after accepting the invitation, the account appeared as an organization Member in `surge-lifecycle-sandbox` and was confirmed in the `engineering` team. Employee onboarding progress showed GitHub Complete. Recorded TC-GH-01 as PASS.
- **`2026-12-22`:** Executed `TC-CON-01` on the live deployment. IT Admin Mock Workspace viewer showed `QA Mock Workspace Employee` with an Active account and active `workspace:engineering` grant. Delivery Inspector showed the `employee.hired` Mock Workspace delivery as Succeeded / Active. After HR authorization, `GET /api/connectors/mock-workspace/accounts` returned HTTP 403. PostgreSQL account and event counts were not independently inspected. Recorded TC-CON-01 as PASS (UI/API).
- **`2026-12-22`:** Executed `TC-CFG-01` on the live deployment. IT Admin's Configured Connectors page displayed all four connector definitions with their types and enabled/disabled states. Swagger `GET /api/connectors` returned HTTP 403 for HR and HTTP 401 after sign-out with Swagger authorization cleared. Recorded TC-CFG-01 as PASS.
- **`2026-12-22`:** Executed the live HR exit flow for `QA Exit Test Employee` (`QA-EXIT-001`). UI rejected an exit date before the start date; Swagger returned HTTP 422 for `2026-12-21`. A valid exit using `2026-12-22` was completed; the employee was subsequently shown as EXITED. A second POST to the exit endpoint returned HTTP 409 (`This employee already has a recorded exit.`), and the UI no longer offered the exit action. Recorded TC-HR-09 and TC-HR-10 as PASS (API/UI scope); PostgreSQL event, delivery, audit and duplicate-count assertions were not independently checked.
- **`2026-12-22`:** Executed `TC-HR-08` on the live deployment as HR. The `QA Test Employee` detail view displayed the expected authoritative employee fields, including status and sequence version. A GET request for the non-existent UUID `00000000-0000-4000-8000-000000000000` returned HTTP 404. Recorded TC-HR-08 as PASS.
- **`2026-12-22`:** Executed `TC-HR-06` on the live HR directory. Searching for `QA Test Employee` by name and by work-email fragment returned the expected employee; the `All` status filter included the exited test record. Recorded UI verification as PASS; the endpoint HTTP status was not separately inspected.
- **`2026-12-22`:** Executed `TC-HR-07` on the live deployment as IT Admin. `/employees` displayed Access Denied; `GET /api/employees`, `GET /api/employees/{id}`, and `POST /api/employees/{id}/exit` each returned HTTP 403. The attempted exit was rejected and did not change the employee. Recorded TC-HR-07 as PASS.
- **`2026-12-22`:** Executed `TC-HR-02` duplicate work-email API check as HR Officer. `POST /api/employees` with `QA-TEST-002` and the already-registered email returned HTTP 409 with the expected duplicate-email message. Together with the prior UI warning and directory search showing no `QA-TEST-002`, recorded `TC-HR-02` as PASS; direct database row counts were not queried.
- **`2026-12-22`:** Executed `TC-HR-05` against the live deployment. IT Admin direct UI navigation to `/employees/new` displayed Access denied; authenticated IT Admin `POST /api/employees` returned `403`; sign-out returned `204`; unauthenticated `POST /api/employees` returned `401`. Marked `TC-HR-05` PASS in both the core-function report and Sprint 1 manual test-case master. `TC-HR-04` remains pending because local PostgreSQL/Docker test execution is unavailable.

- **`2026-12-22` (Thejana / developer verification):** Executed the full backend test suite using disposable loopback PostgreSQL 16.2 with repository migrations: 51 passed, 0 failed, 0 skipped (11.51 s; one Starlette deprecation warning). Supplemented TC-HR-01, TC-HR-04, TC-IDEM-02 and API/DB assertions in TC-HR-03; added stricter per-connector count and post-reconciliation no-repeat assertions. Three hire-wizard component bug checks passed, and the existing BUG-004 API regression passed. GitHub external calls mocked; no live changes. All 36 tracked cases now have scoped PASS evidence. Defect closure by QA and screenshot delivery remain separate.
