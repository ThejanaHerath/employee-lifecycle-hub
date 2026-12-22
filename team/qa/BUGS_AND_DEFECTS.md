# QA Bug & Defect Tracker (`team/qa/BUGS_AND_DEFECTS.md`)

- **Maintained By:** **Pasindu Yatiwella** (`CB018860` — QA) & **Thejana Herath** (`CB017303` — Developer)
- **Last Updated:** `2026-12-22`

> **AI Agent Instruction (Codex / Antigravity):** Check this file whenever fixing bugs. For any defect marked `OPEN`, reproduce the issue, implement the fix + regression test, update `Status` to `FIXED_READY_FOR_RETEST`, and record the fixing commit/notes. Only QA marks a defect `VERIFIED_CLOSED` after retesting.

---

## Defect Summary Table

| Bug ID | Story / Test ID | Severity | Summary | Status | Fix Commit / Notes |
| :---: | :---: | :---: | :--- | :---: | :--- |
| **`BUG-001`** (`ELH-85`) | `US-01` / `TC-AUTH-01` | **High** | Local PostgreSQL connectivity timeout after Supabase accepted credentials hung sign-in without revoking session or re-enabling button | `VERIFIED_CLOSED` | Fixed in `e3a302a` (`db.py`, `supabase_auth.py`); verified `PASS` via `test_hosted_sign_in_revokes_session_when_profile_database_times_out` on `2026-12-15` |
| **`BUG-002`** (`ELH-86`) | `US-06` / `TC-HR-01` & `TC-MON-02` | **Medium** | Register New Hire accepts typo'd/unmapped free-text `job_role` (e.g. `"sofware enginner"`), silently causing both `github_org` & `mock_workspace` outbox deliveries to fail | `FIXED_READY_FOR_RETEST` | Fixed in `f5cb7b3` and preserved in `5032bbc` (`HireWizard.jsx`): native `<select>` dropdowns restricted to active mapped Sprint 1 roles/teams ; 22 Dec developer component regression PASS (native required selects, seeded options only; invalid option cannot pass validation). QA closure pending. |
| **`BUG-003`** (`ELH-87`) | `US-06` / `TC-HR-01` | **Low** | Literal Markdown backticks `` (`Seq v1`) `` render as raw text in Register New Hire page subtitle | `FIXED_READY_FOR_RETEST` | Fixed in `f5cb7b3` and preserved in `5032bbc` (`HireWizard.jsx`): rendered as styled `<code className="seq-pill">Seq v1</code>` badge ; 22 Dec developer component regression PASS (code pill, no raw backticks). QA closure pending. |
| **`BUG-004`** (`ELH-88`) | `US-06` & `US-08` / `TC-HR-01`, `TC-HR-08` | **Medium** | Manager picker and `POST /api/employees` allowed non-manager and `EXITED` staff (e.g., scratch employee `Januli`) to be selected/assigned as a new hire's manager | `FIXED_READY_FOR_RETEST` | Fixed in `f5cb7b3` and preserved in `5032bbc`: `is_manager` migration (`20261216120000_add_employee_is_manager.sql`), 3 seeded active dept managers (`MGR-001`..`MGR-003`), cleaned `Januli`, `managers_only=true` filter + server-side `422` validation, `Manager` badge, and `test_bug_004` regression test ; 22 Dec developer UI component and PostgreSQL regression PASS (filtered managers; API 422 for invalid manager). QA closure pending. |

*(Status lifecycle: `OPEN` -> `IN_PROGRESS` -> `FIXED_READY_FOR_RETEST` -> `VERIFIED_CLOSED`)*

---

## Detailed Defect Entries

### BUG-001 — Sign-In Hangs on Database Session Timeout After Supabase Accepts Credentials
- **Story & Test Case:** `US-01` / `TC-AUTH-01`
- **Severity:** High
- **Status:** `VERIFIED_CLOSED`
- **Reported By & Date:** QA / Dev Review (`2026-12-14`)
- **Steps to Reproduce:**
  1. Sign in on `/login` with valid hosted Supabase credentials while the PostgreSQL profile lookup times out or fails.
  2. Observe the Sign-In button state and session handling.
- **Expected Outcome:** Bounded DB timeout fires cleanly, the accepted Supabase session is revoked so no half-authenticated state persists, a clear service error banner displays, and the Sign-In button re-enables.
- **Actual Outcome (Before Fix):** Request hung indefinitely and left the Sign-In button locked in pending state.
- **Developer Resolution Notes:** Bounded DB session check and browser API timeouts in commit `e3a302a` (`backend/app/db.py`, `backend/app/supabase_auth.py`, `backend/tests/test_supabase_auth.py`).
- **QA Retest (`2026-12-15`):** Verified `test_hosted_sign_in_revokes_session_when_profile_database_times_out` **PASSED** in `pytest -v`. Marked `VERIFIED_CLOSED`.

### BUG-002 — Unmapped / Misspelled `job_role` Accepted Silently on New Hire, Causing Immediate Provisioning Failure
- **Story & Test Case:** `US-06` / `TC-HR-01`, `TC-MON-02`
- **Severity:** Medium
- **Status:** `FIXED_READY_FOR_RETEST`
- **Reported By & Date:** Pasindu (`2026-12-15`)
- **Steps to Reproduce:**
  1. Sign in as HR and open `/employees/new` (`+ Register new hire`).
  2. Enter a misspelled or unmapped `job_role` (reproduced in live Supabase on `2026-12-09`: `employee_code="1"`, `job_role="sofware enginner"`, `department_team="en"`).
  3. Submit the form and inspect `public.event_deliveries` or IT Delivery Inspector.
- **Expected Outcome:** Either HR is restricted to active seeded roles (or shown a clear pre-submit warning that no active mapping rule matches the role) so typos do not silently break Day-1 GitHub and Workspace provisioning.
- **Actual Outcome:** Although `<datalist id="seeded-job-roles">` offers suggestions in `frontend/src/Employees.jsx:836-863`, free-text typos submit with HTTP `201`, and both `github_org` (`03e37fbc`) and `mock_workspace` (`75081b8b`) immediately fail with `"No active access mapping matches the employee."` Additionally, `<input list=...>` filtered `<datalist>` options after selection so re-opening the dropdown only displayed the currently selected text.
- **Developer Resolution Notes:** (`2026-12-16`) Replaced free-text `<HireField list=...>` + `<datalist>` controls for `job_role` and `department_team` with native `<select>` dropdowns (`HireSelect` backed by `SEEDED_JOB_ROLES` and `SEEDED_TEAMS`) in `frontend/src/Employees.jsx`. Verified via `npm run build`.

### BUG-003 — Raw Markdown Backticks Rendered in Register New Hire Subtitle
- **Story & Test Case:** `US-06` / `TC-HR-01`
- **Severity:** Low (Cosmetic UI)
- **Status:** `FIXED_READY_FOR_RETEST`
- **Reported By & Date:** Pasindu (`2026-12-15`)
- **Steps to Reproduce:**
  1. Sign in as HR and navigate to `/employees/new`.
  2. Read the subtitle beneath the **"Register new hire"** heading (`frontend/src/Employees.jsx:795`).
- **Expected Outcome:** Styled code pill showing `Seq v1` (matching the styled `employee.hired` badge right before it).
- **Actual Outcome:** Raw text renders literally as `` event (`Seq v1`). `` with visible backtick characters.
- **Developer Resolution Notes:** (`2026-12-16`) Replaced literal backticks with styled `<code>Seq v1</code>` element in `frontend/src/Employees.jsx`. Verified via `npm run build`.

### BUG-004 — Non-Manager & Exited Employees Appeared in Manager Picker and Were Accepted as `manager_id`
- **Story & Test Case:** `US-06`, `US-08` / `TC-HR-01`, `TC-HR-08`
- **Severity:** Medium
- **Status:** `FIXED_READY_FOR_RETEST`
- **Reported By & Date:** Thejana (`2026-12-16`)
- **Steps to Reproduce:**
  1. Sign in as HR and open `/employees/new`.
  2. Open the **Select a manager** dropdown (`ManagerPicker`).
  3. Observe that previously registered non-manager / `EXITED` staff (e.g., `Januli`, `employment_status='EXITED'`) appeared in the dropdown and were accepted by `POST /api/employees`.
- **Expected Outcome:** Only active pre-configured department managers (`is_manager = true` and `employment_status <> 'EXITED'`) appear in the Manager dropdown and are accepted by `POST /api/employees`; regular newly hired staff never appear as managers, while seeded managers still appear in the HR Directory with a `Manager` badge.
- **Actual Outcome:** Both UI (`GET /api/employees`) and API (`register_hire`) allowed any existing employee row—including regular hires and `EXITED` employees—to be assigned as `manager_id`.
- **Developer Resolution Notes:** (`2026-12-16`) Added DDL migration `supabase/migrations/20261216120000_add_employee_is_manager.sql` (`is_manager boolean not null default false` + partial index `employees_active_managers_idx`), applied to live Supabase (`ivxnivbhtqzfuzketlku`), cleaned up scratch `Januli` test records, and seeded 3 active department managers (`MGR-001` Roshan Jayawardena — Engineering, `MGR-002` Nimali Perera — QA, `MGR-003` Kasun Wijesinghe — Product; mirrored in `supabase/seed_managers.sql`). Updated `GET /api/employees?managers_only=true`, enforced server-side `422` validation in `backend/app/employees.py`, updated `ManagerPicker` + added `ManagerBadge` in `frontend/src/Employees.jsx`, and added `test_bug_004_only_active_managers_are_listed_and_accepted_as_manager` in `backend/tests/test_employees_api.py`.

---

## Developer regression follow-up — 22 December 2026

All existing fixes for BUG-002, BUG-003 and BUG-004 passed targeted component tests (JSDOM with the actual HireWizard and synthetic manager response), and the BUG-004 PostgreSQL API test passed. The frontend production build succeeded. No application code changes were required; the fixes are already present on main. See [execution evidence](../developer/evidence/2026-12-22-sprint-1-verification.md). BUG-001 remains VERIFIED_CLOSED. Per the QA workflow, BUG-002..004 remain FIXED_READY_FOR_RETEST until Pasindu reviews this evidence and records formal VERIFIED_CLOSED; this developer run is not attributed to QA.

## Copy Template for New Defects

```markdown
### BUG-004 — [Short Title]
- **Story & Test Case:** `US-XX` / `TC-XXX-01`
- **Severity:** High / Medium / Low
- **Status:** `OPEN`
- **Reported By & Date:** Pasindu (`YYYY-MM-DD`)
- **Steps to Reproduce:**
  1. ...
  2. ...
- **Expected Outcome:** ...
- **Actual Outcome:** ...
- **Developer Resolution Notes:** *(Filled by Thejana / Codex when fixed)*
```
