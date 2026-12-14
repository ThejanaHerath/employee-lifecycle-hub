# QA Bug & Defect Tracker (`team/qa/BUGS_AND_DEFECTS.md`)

- **Maintained By:** **Pasindu Yatiwella** (`CB018860` — QA) & **Thejana Herath** (`CB017303` — Developer)
- **Last Updated:** `2026-12-15`

> **AI Agent Instruction (Codex / Antigravity):** Check this file whenever fixing bugs. For any defect marked `OPEN`, reproduce the issue, implement the fix + regression test, update `Status` to `FIXED_READY_FOR_RETEST`, and record the fixing commit/notes. Only QA marks a defect `VERIFIED_CLOSED` after retesting.

---

## Defect Summary Table

| Bug ID | Story / Test ID | Severity | Summary | Status | Fix Commit / Notes |
| :---: | :---: | :---: | :--- | :---: | :--- |
| **`BUG-001`** | `US-01` / `TC-AUTH-01` | **High** | Local PostgreSQL connectivity timeout after Supabase accepted credentials hung sign-in without revoking session or re-enabling button | `VERIFIED_CLOSED` | Fixed in `e3a302a` (`db.py`, `supabase_auth.py`); verified `PASS` via `test_hosted_sign_in_revokes_session_when_profile_database_times_out` on `2026-12-15` |
| **`BUG-002`** | `US-06` / `TC-HR-01` & `TC-MON-02` | **Medium** | Register New Hire accepts typo'd/unmapped free-text `job_role` (e.g. `"sofware enginner"`), silently causing both `github_org` & `mock_workspace` outbox deliveries to fail | `OPEN` | Evidenced in live Supabase (`employees.id=2426b114...`, deliveries `03e37fbc` & `75081b8b`); recommend `<select>` or pre-submit unmapped-role warning in `Employees.jsx:836-863` |
| **`BUG-003`** | `US-06` / `TC-HR-01` | **Low** | Literal Markdown backticks `` (`Seq v1`) `` render as raw text in Register New Hire page subtitle | `OPEN` | Located at `frontend/src/Employees.jsx:795` — replace `` (`Seq v1`) `` with `<code>Seq v1</code>` |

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
- **Status:** `OPEN`
- **Reported By & Date:** Pasindu (`2026-12-15`)
- **Steps to Reproduce:**
  1. Sign in as HR and open `/employees/new` (`+ Register new hire`).
  2. Enter a misspelled or unmapped `job_role` (reproduced in live Supabase on `2026-12-09`: `employee_code="1"`, `job_role="sofware enginner"`, `department_team="en"`).
  3. Submit the form and inspect `public.event_deliveries` or IT Delivery Inspector.
- **Expected Outcome:** Either HR is restricted to active seeded roles (or shown a clear pre-submit warning that no active mapping rule matches the role) so typos do not silently break Day-1 GitHub and Workspace provisioning.
- **Actual Outcome:** Although `<datalist id="seeded-job-roles">` offers suggestions in `frontend/src/Employees.jsx:836-863`, free-text typos submit with HTTP `201`, and both `github_org` (`03e37fbc`) and `mock_workspace` (`75081b8b`) immediately fail with `"No active access mapping matches the employee."`
- **Developer Resolution Notes:** *Pending Developer triage (Thejana).*

### BUG-003 — Raw Markdown Backticks Rendered in Register New Hire Subtitle
- **Story & Test Case:** `US-06` / `TC-HR-01`
- **Severity:** Low (Cosmetic UI)
- **Status:** `OPEN`
- **Reported By & Date:** Pasindu (`2026-12-15`)
- **Steps to Reproduce:**
  1. Sign in as HR and navigate to `/employees/new`.
  2. Read the subtitle beneath the **"Register new hire"** heading (`frontend/src/Employees.jsx:795`).
- **Expected Outcome:** Styled code pill showing `Seq v1` (matching the styled `employee.hired` badge right before it).
- **Actual Outcome:** Raw text renders literally as `` event (`Seq v1`). `` with visible backtick characters.
- **Developer Resolution Notes:** *Pending Developer fix (Thejana).*

---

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
