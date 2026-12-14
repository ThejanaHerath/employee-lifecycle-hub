# Quality Assurance (QA) Progress Tracker (`team/qa/PROGRESS.md`)

- **Owner:** **Pasindu Yatiwella** (`CB018860`) — **Quality Assurance (QA) Engineer**
- **Last Updated:** `2026-12-15`

> **Workflow with Developer & Codex:** Check `team/developer/PROGRESS.md` Section 4 to see which modules are `READY_FOR_QA`. As you run tests below, update `Status` (`TODO` -> `DRAFTED` -> `PASS` / `FAIL`). Log any failures in [`BUGS_AND_DEFECTS.md`](./BUGS_AND_DEFECTS.md) with status `OPEN` so Thejana/Codex can fix them automatically.

---

## 1. Completed So Far (`DONE`)
- [x] Mapped planned QA test case IDs (`TC-AUTH`, `TC-HR`, `TC-CFG`, `TC-CON`, `TC-GH`, `TC-IDEM`, `TC-MON`, plus Sprint 2 suites) to all 47 User Stories (`docs/PROJECT_SPEC_AND_BACKLOG.md`).
- [x] Reviewed testability of Sprint 1 SMART Acceptance Criteria (`US-01` – `US-17`), ensuring negative/OWASP checks (`401`, `403`, `409`, rollback, duplicate suppression) are explicitly covered.

---

## 2. Sprint 1 QA Action Checklist (Due Before 21 Dec 2026)
- [ ] **By 9 Dec:** Collect 2–3 test GitHub usernames from teammates and record them in Section 4 below for live GitHub Organization invite/revocation testing.
- [x] **By 12 Dec:** Populate `Template for Mannual Test Case.docx` (`Feature #`, `Feature name`, `Steps`, `Expected outcome`) for all 36 Sprint 1 test cases listed below (Word file populated + Git mirror in [`SPRINT_1_MANUAL_TEST_CASES.md`](./SPRINT_1_MANUAL_TEST_CASES.md)).
- [ ] **By 13 Dec:** Set up shared Postman collection (or `pytest` verification suite) covering FastAPI `/docs` endpoints (`200`, `401`, `403`, `409`).
- [ ] **13–18 Dec:** Execute all Sprint 1 Manual & API tests, log defects in `BUGS_AND_DEFECTS.md`, and capture Pass/Fail screenshots.
- [ ] **By 19 Dec:** Re-test bug fixes and deliver final executed test table + defect summary screenshots to Janith (Scrum Master) for `Sprint_1_Documentation_Template(2).docx`.

---

## 3. Sprint 1 Test Case Execution Matrix (`US-01` – `US-17`)

| Test ID(s) | Story | Test Focus (Happy Path & Negative / Security Checks) | Case Drafted? | Execution Status |
| :--- | :---: | :--- | :---: | :---: |
| `TC-AUTH-01`..`03` | `US-01` | Valid role sign-in, generic invalid-credential message, unauthenticated `401` denial | `[x]` | `DRAFTED` |
| `TC-AUTH-04` | `US-02` | Sign-out terminates session; subsequent protected call rejected | `[x]` | `DRAFTED` |
| `TC-AUTH-05`..`07` | `US-03` | **Forgot password?** request, identical response for known/unknown emails, rate limiting | `[x]` | `DRAFTED` |
| `TC-AUTH-08`..`11` | `US-04` | Valid one-time password reset, expired/reused link rejected, old password rejected | `[x]` | `DRAFTED` |
| `TC-AUTH-12`..`15` | `US-05` | **Change password** from login, valid update, wrong current password rejected, unauth denied | `[x]` | `DRAFTED` |
| `TC-HR-01`..`05` | `US-06` | Atomic Hire + `employee.hired` event, duplicate email `409`, field validation, rollback, non-HR `403` | `[x]` | `DRAFTED` |
| `TC-HR-06`..`07` | `US-07` | HR directory search by name/email; non-HR role blocked with `403` | `[x]` | `DRAFTED` |
| `TC-HR-08` | `US-08` | Open employee record and verify authoritative fields & `sequence_version` | `[x]` | `DRAFTED` |
| `TC-HR-09`..`10` | `US-09` | Record employee exit atomically (`employee.exited`); duplicate exit request rejected | `[x]` | `DRAFTED` |
| `TC-CFG-01` | `US-10` | IT Admin views configured connectors & statuses; non-authorized role check | `[x]` | `DRAFTED` |
| `TC-CON-01` | `US-11` | Commit hire event -> Mock Workspace creates 1 active account & mapped grant | `[x]` | `DRAFTED` |
| `TC-GH-01`..`02` | `US-12` | Commit hire event -> **Real GitHub Org** team invite/membership created; missing handle handled | `[x]` | `DRAFTED` |
| `TC-CON-02` | `US-13` | Commit exit event -> Mock Workspace revokes hub-managed grants | `[x]` | `DRAFTED` |
| `TC-GH-03` | `US-14` | Commit exit event -> **Real GitHub Org** membership / pending invite revoked | `[x]` | `DRAFTED` |
| `TC-IDEM-01`..`02` | `US-15` | Redeliver & overlap same hire event -> still exactly 1 account & 1 grant per platform | `[x]` | `DRAFTED` |
| `TC-MON-01`..`02` | `US-16` | IT Admin inspects succeeded & failed deliveries (sanitized error, dispatch vs observed state) | `[x]` | `DRAFTED` |
| `TC-MON-03` | `US-17` | HR views per-platform onboarding progress badges without raw stack traces/secrets | `[x]` | `DRAFTED` |

---

## 4. Sandbox Test Accounts & Identities (Safe Non-Secret Identifiers Only)
*Never paste real passwords or tokens here!*

| Purpose | Identifier / Handle | Notes |
| :--- | :--- | :--- |
| Test GitHub Account #1 | `TBD` | Secondary/student GitHub handle for `TC-GH-01..03` |
| Test GitHub Account #2 | `TBD` | Backup GitHub handle for live Sprint 1 Review demo |
| Synthetic Role Emails | `hr@surge-demo.test`, `it@surge-demo.test`, `auditor@surge-demo.test`, `manager@surge-demo.test`, `employee@surge-demo.test`, `payroll@surge-demo.test` | To be seeded in Supabase Auth |

---

## 5. Sprint 2 QA Backlog Preview (After 21 Dec 2026)
- [ ] Manual & automated tests for Extended Lifecycle (`TC-LC-01..05`), Rules (`TC-CFG-02..06`), Out-of-order & `SUPERSEDED` (`TC-ORDER-01..03`), **Real Jira Cloud Groups** (`TC-JIRA-01..04`), **Mock Payroll** (`TC-MPAY-01..06`), Retry/Replay (`TC-REC-01..04`), Inbound Webhooks (`TC-IN-01..04`), Audit Immutability (`TC-AUD-01..02`), and Employee/Manager isolation (`TC-VIS-01..07`).
- [ ] Automated UI E2E test suite (Playwright) + automated API test evidence (`pytest` / Newman) for Final Solution Report.

---

## 6. QA Activity Log
- **`2026-12-08`:** Initialized `team/qa/` workspace and Sprint 1 test execution matrix (`36` planned test cases across `US-01`–`US-17`).
- **`2026-12-15`:** Pre-populated all `36` structured Sprint 1 Manual Test Cases (`TC-AUTH-01`..`TC-MON-03`) into `Project Management/Template for Mannual Test Case.docx` and mirrored them in `team/qa/SPRINT_1_MANUAL_TEST_CASES.md`, ready for live execution and Actual Outcome / Pass-Fail recording.
