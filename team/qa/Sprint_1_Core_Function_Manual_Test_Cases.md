# Sprint 1 — Core Function Manual Test Cases

**Core Function:** Add New Employee (Register New Hire) — US-06  
**Test role:** HR Officer  
**Environment:** Employee Lifecycle Hub web application  
**Execution date:** 21–22 December 2026  
**Test data:** Synthetic employee data only. Results below reflect checks actually performed through the user interface.

## Test case summary

| Feature # | Feature name | Expected outcome | Actual outcome | Status |
|---|---|---|---|---|
| TC-HR-01 | Valid new employee registration | Create one employee record with Active status and sequence version 1, and publish one `employee.hired` event in the same database transaction. | Employee created successfully. It showed Active and Seq v1; role, team and manager were displayed. The record was found in the directory and detail view. Mock Workspace showed Complete; GitHub showed Pending because no username was supplied. The event record and atomic transaction were not independently inspected. | **PARTIAL PASS** — UI passed; database/event verification pending |
| TC-HR-02 | Duplicate work email prevention | Reject the duplicate work email, create no second employee record and return HTTP 409 Conflict from the relevant API. | Review screen displayed “An employee with that work email already exists.” Directory search for QA-TEST-002 returned “No employees found.” Authenticated HR Officer `POST /api/employees` using employee code `QA-TEST-002` and the existing email `qa.test.employee001@example.com` returned **HTTP 409** with `An employee with that work email already exists.` The duplicate guard runs before employee/event/outbox writes; database row counts were not separately queried. | **PASS** — UI + API verified; DB counts not independently queried |
| TC-HR-03 | Required field and invalid email validation | Prevent progression when required fields are missing or when the work email has an invalid format. | Browser displayed “Please fill in this field” for missing required fields and blocked progression. For `notanemail`, the browser displayed an email-format warning stating that the address was missing “@”. | **PASS** — Browser/UI validation |
| TC-HR-04 | Atomic transaction / rollback on event failure | If event creation fails, the transaction should roll back so that neither the employee record nor the lifecycle event is committed. | Not executed. The available UI did not provide a controlled event-failure option, and database evidence was not available during this test session. | **PENDING** — Developer/database evidence required |
| TC-HR-05 | Non-HR authorization for employee registration | A non-HR caller should be denied employee registration; the API should return HTTP 403 and unauthenticated requests HTTP 401. | Signed in as IT Admin. Direct UI navigation to `/employees/new` displayed **Access denied**. Authenticated `POST /api/employees` returned **HTTP 403** (`Your role does not have access to this resource.`). After sign-out (**HTTP 204**), repeating the request without authorization returned **HTTP 401** (`Sign in to continue.`). Requests were rejected before employee registration; database row counts were not separately queried. | **PASS** — UI + API authorization verified |

## Detailed test steps

### TC-HR-01 — Valid new employee registration
1. Sign in as HR Officer.
2. Open **Register new hire**.
3. Enter employee code `QA-TEST-001`, name `QA Test Employee`, email `qa.test.employee001@example.com`, and the start date.
4. Select job role **QA Engineer**, department/team **QA**, and reporting manager **Nimali Perera**.
5. Leave GitHub username blank, review the details, and register the hire.

**Expected:** One Active employee record with `sequence_version = 1`, and one `employee.hired` event committed in the same database transaction.

### TC-HR-02 — Duplicate work email prevention
1. Start a second hire with employee code `QA-TEST-002` and name `Duplicate Test Employee`.
2. Reuse `qa.test.employee001@example.com`.
3. Continue to the Review step and confirm the duplicate email warning.
4. Search the directory for `QA-TEST-002`; no duplicate record is displayed.
5. Sign in to Swagger as HR Officer and submit `POST /api/employees` with employee code `QA-TEST-002` and the same existing work email.

**Expected:** Duplicate work email is rejected in the UI and API; API returns HTTP 409 Conflict; no second employee is created. The duplicate guard is before employee/event/outbox writes. Database row counts were not queried directly.

**Actual API response:** HTTP 409 with `An employee with that work email already exists.`

### TC-HR-03 — Required field and invalid email validation
1. Leave required fields blank and click **Continue**.
2. Enter only the employee code and retry.
3. Enter employee code and full name but leave work email blank; retry.
4. Enter `notanemail` as the work email and retry.

**Expected:** The form blocks progression for missing required fields and invalid email format.

### TC-HR-04 — Atomic transaction / rollback on event failure
1. Requires a controlled event-persistence failure or test hook.
2. Trigger a hire where `employee.hired` event creation fails.
3. Inspect employee and event records in the database.

**Expected:** The transaction rolls back; neither employee record nor lifecycle event is committed.

**Execution status:** Not executed — developer/database evidence required.

### TC-HR-05 — Non-HR authorization for employee registration
1. Sign in as IT Admin (`it@surge-demo.test`).
2. Open `/employees/new` directly and confirm the UI denies access.
3. In Swagger, authorize with the IT Admin bearer token and submit `POST /api/employees` using the existing QA test employee payload.
4. Sign out, then repeat `POST /api/employees` without an Authorization header.

**Expected:** UI access is denied; authenticated non-HR request returns HTTP 403; unauthenticated request returns HTTP 401; no hire is created.

**Actual:** UI displayed **Access denied**. Authenticated API request returned **403 Forbidden** with `Your role does not have access to this resource.`. `POST /api/auth/sign-out` returned **204**. The request without authorization returned **401 Unauthorized** with `Sign in to continue.`. Both hire requests were rejected before registration; database row counts were not separately queried.

**Execution status:** **PASS** — UI + API authorization verified.

## Execution notes

- **UI evidence captured:** Successful hire and record view; duplicate email warning plus no directory result for QA-TEST-002; required-field and invalid-email browser validation; IT Admin was denied access to `/employees/new`.
- **API evidence captured:** HR Officer duplicate-email `POST /api/employees` returned HTTP 409 with the expected duplicate-email message. IT Admin hire request returned HTTP 403; after sign-out (HTTP 204), unauthenticated hire request returned HTTP 401. The requests were rejected before a hire was created. Database row counts were not separately queried.
- **Pending backend checks / limitations:** `TC-HR-01` lifecycle-event, outbox and audit atomic-commit evidence was not independently inspected. `TC-HR-04` rollback-on-failure was not executed because a controlled database failure test requires the local PostgreSQL test environment. For `TC-HR-02`, the UI and API duplicate-email guard passed, but database row counts were not separately queried.
- **Screenshot evidence index:** See [`EVIDENCE_INDEX.md`](./EVIDENCE_INDEX.md) for the suggested local screenshot filenames and token-redaction reminders. Screenshots remain in the QA owner's local `test ss` folder and are not embedded in this Markdown report.
- **Status key:** PASS = all criteria within the stated execution scope were verified. PASS (UI) / PASS (UI validation) = the named UI behaviours were verified, while unexecuted API or database sub-assertions remain explicitly noted. PARTIAL PASS = the primary UI flow passed but a required backend criterion remains unverified. PENDING = the test was not executed.
