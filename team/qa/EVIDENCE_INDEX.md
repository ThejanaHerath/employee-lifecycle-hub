# Sprint 1 QA — Screenshot Evidence Index

**Project:** Surge Global — Event-Driven Employee Lifecycle Hub  
**QA execution date:** 21–22 December 2026  
**Evidence repository:** `team/qa/evidence/`

> All 45 uploaded Sprint 1 QA screenshot files below are present in `team/qa/evidence/` with normalized `.png` filenames. All authenticated API / Swagger cURL screenshots in `evidence/api-redacted/` have had their `Authorization: Bearer` token values redacted (`Bearer [REDACTED]'`), prior unredacted blobs were purged from `main` history, and all demo sessions captured during QA testing were revoked in Supabase `auth.sessions`.

## Execution summary

- **36/36** Sprint 1 test cases (`TC-AUTH-01` to `TC-MON-03`) have recorded **`PASS`** evidence at the combined scope stated in [`PROGRESS.md`](PROGRESS.md) and [`SPRINT_1_MANUAL_TEST_CASES.md`](SPRINT_1_MANUAL_TEST_CASES.md).
- Developer follow-up: **51 passed, 0 failed, 0 skipped** on isolated local PostgreSQL 16.2 + `3/3` `HireWizard` component bug regression checks + read-only hosted Supabase PostgreSQL 17 atomic row audit ([Developer verification report](../developer/evidence/2026-12-22-sprint-1-verification.md)).

## A. Core Function — Add New Employee (`US-06` · 8 Files)

| Uploaded | Test | Repository file |
| :---: | :--- | :--- |
| [x] | `TC-HR-01` | [`TC-HR-01-01_Optional_GitHub_Account.png`](evidence/core-function-us06/TC-HR-01-01_Optional_GitHub_Account.png) |
| [x] | `TC-HR-01` | [`TC-HR-01-02_Hire_Review_Details.png`](evidence/core-function-us06/TC-HR-01-02_Hire_Review_Details.png) |
| [x] | `TC-HR-02` | [`TC-HR-02-01_Duplicate_Email_Error.png`](evidence/core-function-us06/TC-HR-02-01_Duplicate_Email_Error.png) |
| [x] | `TC-HR-02` | [`TC-HR-02-02_No_Employees_Found.png`](evidence/core-function-us06/TC-HR-02-02_No_Employees_Found.png) |
| [x] | `TC-HR-03` | [`TC-HR-03-01_Employee_Code_Required.png`](evidence/core-function-us06/TC-HR-03-01_Employee_Code_Required.png) |
| [x] | `TC-HR-03` | [`TC-HR-03-02_Full_Name_Required.png`](evidence/core-function-us06/TC-HR-03-02_Full_Name_Required.png) |
| [x] | `TC-HR-03` | [`TC-HR-03-03_Work_Email_Required.png`](evidence/core-function-us06/TC-HR-03-03_Work_Email_Required.png) |
| [x] | `TC-HR-03` | [`TC-HR-03-04_Invalid_Work_Email.png`](evidence/core-function-us06/TC-HR-03-04_Invalid_Work_Email.png) |

## B. Other Sprint 1 UI & Integration Evidence (`29` Files)

### Authentication — 8 files

| Uploaded | Test | File |
| :---: | :--- | :--- |
| [x] | `TC-AUTH-01` | [`TC-AUTH-01-01_Sign_In_Page.png`](evidence/sprint1/02_Other_Sprint1_Tests/Authentication/TC-AUTH-01-01_Sign_In_Page.png) |
| [x] | `TC-AUTH-02` | [`TC-AUTH-02-01_Invalid_HR_Login.png`](evidence/sprint1/02_Other_Sprint1_Tests/Authentication/TC-AUTH-02-01_Invalid_HR_Login.png) |
| [x] | `TC-AUTH-02` | [`TC-AUTH-02-02_Unknown_User_Login.png`](evidence/sprint1/02_Other_Sprint1_Tests/Authentication/TC-AUTH-02-02_Unknown_User_Login.png) |
| [x] | `TC-AUTH-05` | [`TC-AUTH-05-01_Forgot_Password_Page.png`](evidence/sprint1/02_Other_Sprint1_Tests/Authentication/TC-AUTH-05-01_Forgot_Password_Page.png) |
| [x] | `TC-AUTH-05` | [`TC-AUTH-05-02_Empty_Email_Validation.png`](evidence/sprint1/02_Other_Sprint1_Tests/Authentication/TC-AUTH-05-02_Empty_Email_Validation.png) |
| [x] | `TC-AUTH-05` | [`TC-AUTH-05-03_Invalid_Email_Validation.png`](evidence/sprint1/02_Other_Sprint1_Tests/Authentication/TC-AUTH-05-03_Invalid_Email_Validation.png) |
| [x] | `TC-AUTH-06` | [`TC-AUTH-06-01_Check_Email_Response_A.png`](evidence/sprint1/02_Other_Sprint1_Tests/Authentication/TC-AUTH-06-01_Check_Email_Response_A.png) |
| [x] | `TC-AUTH-06` | [`TC-AUTH-06-02_Check_Email_Response_B.png`](evidence/sprint1/02_Other_Sprint1_Tests/Authentication/TC-AUTH-06-02_Check_Email_Response_B.png) |

### Connectors & GitHub — 11 files

| Uploaded | Test | File |
| :---: | :--- | :--- |
| [x] | `TC-CFG-01` | [`TC-CFG-01-01_Connector_Configuration.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-CFG-01-01_Connector_Configuration.png) |
| [x] | `TC-CON-01` | [`TC-CON-01-01_Mock_Workspace_Account_Grant.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-CON-01-01_Mock_Workspace_Account_Grant.png) |
| [x] | `TC-CON-01` | [`TC-CON-01-02_Mock_Workspace_Delivery_Succeeded.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-CON-01-02_Mock_Workspace_Delivery_Succeeded.png) |
| [x] | `TC-CON-02` | [`TC-CON-02-01_Mock_Workspace_Revoked.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-CON-02-01_Mock_Workspace_Revoked.png) |
| [x] | `TC-CON-02` | [`TC-CON-02-02_Exit_Delivery_Revoked.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-CON-02-02_Exit_Delivery_Revoked.png) |
| [x] | `TC-GH-01` | [`TC-GH-01-01_HR_GitHub_Access_Complete.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-GH-01-01_HR_GitHub_Access_Complete.png) |
| [x] | `TC-GH-01` | [`TC-GH-01-02_GitHub_Delivery_Result.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-GH-01-02_GitHub_Delivery_Result.png) |
| [x] | `TC-GH-01` | [`TC-GH-01-03_GitHub_Organization_Membership.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-GH-01-03_GitHub_Organization_Membership.png) |
| [x] | `TC-GH-02` | [`TC-GH-02-01_GitHub_Failure_Mock_Success.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-GH-02-01_GitHub_Failure_Mock_Success.png) |
| [x] | `TC-GH-03` | [`TC-GH-03-01_GitHub_Revocation_Delivery.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-GH-03-01_GitHub_Revocation_Delivery.png) |
| [x] | `TC-GH-03` | [`TC-GH-03-02_GitHub_Member_Revoked.png`](evidence/sprint1/02_Other_Sprint1_Tests/Connectors%20%26%20GitHub/TC-GH-03-02_GitHub_Member_Revoked.png) |

### HR Directory & Employee — 6 files

| Uploaded | Test | File |
| :---: | :--- | :--- |
| [x] | `TC-HR-06` | [`TC-HR-06-01_Search_By_Name.png`](evidence/sprint1/02_Other_Sprint1_Tests/HR%20Directory%20%26%20Employee/TC-HR-06-01_Search_By_Name.png) |
| [x] | `TC-HR-06` | [`TC-HR-06-02_Search_By_Email.png`](evidence/sprint1/02_Other_Sprint1_Tests/HR%20Directory%20%26%20Employee/TC-HR-06-02_Search_By_Email.png) |
| [x] | `TC-HR-07` | [`TC-HR-07-01_IT_Admin_Directory_Access_Denied.png`](evidence/sprint1/02_Other_Sprint1_Tests/HR%20Directory%20%26%20Employee/TC-HR-07-01_IT_Admin_Directory_Access_Denied.png) |
| [x] | `TC-HR-08` | [`TC-HR-08-01_Employee_Detail_View.png`](evidence/sprint1/02_Other_Sprint1_Tests/HR%20Directory%20%26%20Employee/TC-HR-08-01_Employee_Detail_View.png) |
| [x] | `TC-HR-09` | [`TC-HR-09-01_Exit_Confirmation.png`](evidence/sprint1/02_Other_Sprint1_Tests/HR%20Directory%20%26%20Employee/TC-HR-09-01_Exit_Confirmation.png) |
| [x] | `TC-HR-09` | [`TC-HR-09-02_Exit_Recorded_Offboarding_Complete.png`](evidence/sprint1/02_Other_Sprint1_Tests/HR%20Directory%20%26%20Employee/TC-HR-09-02_Exit_Recorded_Offboarding_Complete.png) |

### Idempotency & Monitoring — 4 files

| Uploaded | Test | File |
| :---: | :--- | :--- |
| [x] | `TC-IDEM-01` | [`TC-IDEM-01-01_Duplicate_Event_Ignored.png`](evidence/sprint1/02_Other_Sprint1_Tests/Idempotency%20%26%20Monitoring/TC-IDEM-01-01_Duplicate_Event_Ignored.png) |
| [x] | `TC-MON-01` | [`TC-MON-01-01_Delivery_Inspector_Event_Details.png`](evidence/sprint1/02_Other_Sprint1_Tests/Idempotency%20%26%20Monitoring/TC-MON-01-01_Delivery_Inspector_Event_Details.png) |
| [x] | `TC-MON-03` | [`TC-MON-03-01_HR_Progress_Failed_GitHub_Complete_Workspace.png`](evidence/sprint1/02_Other_Sprint1_Tests/Idempotency%20%26%20Monitoring/TC-MON-03-01_HR_Progress_Failed_GitHub_Complete_Workspace.png) |
| [x] | `TC-MON-03` | [`TC-MON-03-02_HR_Offboarding_Progress_Complete.png`](evidence/sprint1/02_Other_Sprint1_Tests/Idempotency%20%26%20Monitoring/TC-MON-03-02_HR_Offboarding_Progress_Complete.png) |

## C. Redacted Swagger / REST API Evidence (`8` Files)

All authenticated Swagger cURL screenshots below have had their `Authorization: Bearer` token values masked (`Bearer [REDACTED]'`) and their prior demo sessions invalidated in Supabase Auth.

| Uploaded | Test | File | Security Review |
| :---: | :--- | :--- | :--- |
| [x] | `TC-HR-02` | [`TC-HR-02-04_API_Duplicate_Email_409.png`](evidence/api-redacted/TC-HR-02-04_API_Duplicate_Email_409.png) | Bearer token redacted (`HTTP 409`) |
| [x] | `TC-HR-05` | [`TC-HR-05-03_API_403.png`](evidence/api-redacted/TC-HR-05-03_API_403.png) | Bearer token redacted (`HTTP 403`) |
| [x] | `TC-HR-05` | [`TC-HR-05-04_Sign_Out_204.png`](evidence/api-redacted/TC-HR-05-04_Sign_Out_204.png) | Bearer token redacted (`HTTP 204`) |
| [x] | `TC-HR-05` | [`TC-HR-05-05_Unauthenticated_API_401.png`](evidence/api-redacted/TC-HR-05-05_Unauthenticated_API_401.png) | Unauthenticated request — no bearer token (`HTTP 401`) |
| [x] | `TC-HR-07` | [`TC-HR-07-02_API_List_403.png`](evidence/api-redacted/TC-HR-07-02_API_List_403.png) | Bearer token redacted (`HTTP 403`) |
| [x] | `TC-HR-09` | [`TC-HR-09-01_Invalid_Exit_Date_422.png`](evidence/api-redacted/TC-HR-09-01_Invalid_Exit_Date_422.png) | Bearer token redacted (`HTTP 422`) |
| [x] | `TC-HR-09` | [`TC-HR-09-02_Valid_Exit_200.png`](evidence/api-redacted/TC-HR-09-02_Valid_Exit_200.png) | Bearer token redacted (`HTTP 200`) |
| [x] | `TC-HR-10` | [`TC-HR-10-01_Duplicate_Exit_409.png`](evidence/api-redacted/TC-HR-10-01_Duplicate_Exit_409.png) | Bearer token redacted (`HTTP 409`) |

## D. Evidence handling rules

- Keep API request / cURL screenshots only after fully masking the entire `Authorization: Bearer ...` value.
- Never upload passwords, access tokens, refresh tokens, cookies, or `.env` secrets to the repository.
