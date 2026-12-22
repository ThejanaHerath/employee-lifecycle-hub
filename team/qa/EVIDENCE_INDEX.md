# Sprint 1 QA — Screenshot Evidence Index

**Project:** Surge Global — Event-Driven Employee Lifecycle Hub  
**QA execution date:** 21–22 December 2026  
**Evidence storage:** Local `test ss` folder (screenshots are not uploaded to this repository)

> This index lists the evidence filenames requested during the live test run. Tick each item only after confirming that the screenshot exists in the local folder. Before using API screenshots in a submission, redact the full `Authorization: Bearer ...` value and any credentials. Never include passwords, access tokens, refresh tokens, or secrets in committed evidence.

## Current execution summary

- **36** Sprint 1 test cases tracked, **36 recorded PASS** at combined live/local scope. No remaining partial or pending entries.
- **51/51** backend pytest checks passed on disposable loopback PostgreSQL 16.2 (zero skips).
- TC-HR-01, TC-HR-04, TC-IDEM-02 and TC-HR-03 additional assertions: [developer execution evidence](../developer/evidence/2026-12-22-sprint-1-verification.md). This is local database proof, not a new hosted PostgreSQL or real GitHub run.
- Screenshot checkboxes below remain unverified; these filenames are an index, not uploaded screenshots.

## A. Core Function — Add New Employee (US-06)

These are the most relevant screenshots for the detailed lecturer report.

| Saved? | Test | Filename | Evidence |
| :---: | :--- | :--- | :--- |
| [ ] | TC-HR-01 | `TC-HR-01-01_Optional_GitHub_Account.png` | Optional GitHub account field (supporting evidence) |
| [ ] | TC-HR-01 | `TC-HR-01-02_Hire_Review_Details.png` | Hire review details before submission (supporting evidence) |
| [ ] | TC-HR-02 | `TC-HR-02-04_API_Duplicate_Email_409.png` | Duplicate email API response HTTP 409; redact bearer token |
| [ ] | TC-HR-03 | `TC-HR-03-01_Employee_Code_Required.png` | Required employee code validation |
| [ ] | TC-HR-03 | `TC-HR-03-02_Full_Name_Required.png` | Required full name validation |
| [ ] | TC-HR-03 | `TC-HR-03-03_Work_Email_Required.png` | Required work email validation |
| [ ] | TC-HR-03 | `TC-HR-03-04_Invalid_Work_Email.png` | Invalid email format validation |
| [ ] | TC-HR-05 | `TC-HR-05-01_IT_Admin_Login.png` | IT Admin role used for authorization test |
| [ ] | TC-HR-05 | `TC-HR-05-02_UI_Access_Denied.png` | Non-HR user blocked from hire UI |
| [ ] | TC-HR-05 | `TC-HR-05-03_API_403.png` | Authenticated non-HR API denial; redact bearer token |
| [ ] | TC-HR-05 | `TC-HR-05-04_Sign_Out_204.png` | Sign-out response; redact bearer token in request |
| [ ] | TC-HR-05 | `TC-HR-05-05_Unauthenticated_API_401.png` | Unauthenticated hire API denial |

**TC-HR-04:** Three local database failure-injection variants passed; use the [recorded test output](../developer/evidence/2026-12-22-sprint-1-verification.md) as evidence.

## B. Additional Sprint 1 UI / API / integration evidence

| Saved? | Test | Filename | Evidence |
| :---: | :--- | :--- | :--- |
| [ ] | TC-HR-06 | `TC-HR-06-01_Search_By_Name.png` | Employee directory name search |
| [ ] | TC-HR-06 | `TC-HR-06-02_Search_By_Email.png` | Employee directory email search |
| [ ] | TC-HR-08 | `TC-HR-08-01_Employee_Detail_View.png` | Authoritative employee detail view |
| [ ] | TC-HR-09 | `TC-HR-09-01_Invalid_Exit_Date_422.png` | Invalid exit date API response; redact bearer token |
| [ ] | TC-HR-09 | `TC-HR-09-02_Valid_Exit_200.png` | Successful exit API response; redact bearer token |
| [ ] | TC-HR-10 | `TC-HR-10-01_Duplicate_Exit_409.png` | Duplicate exit API response; redact bearer token |
| [ ] | TC-CFG-01 | `TC-CFG-01-01_Connector_Configuration.png` | Four configured connectors and enabled/disabled states |
| [ ] | TC-CON-01 | `TC-CON-01-01_Mock_Workspace_Account_Grant.png` | Active Mock Workspace account and engineering grant |
| [ ] | TC-CON-01 | `TC-CON-01-02_Mock_Workspace_Delivery_Succeeded.png` | Successful Mock Workspace hire delivery |
| [ ] | TC-GH-01 | `TC-GH-01-01_HR_GitHub_Access_Complete.png` | HR onboarding GitHub access marked Complete |
| [ ] | TC-GH-01 | `TC-GH-01-02_GitHub_Delivery_Result.png` | GitHub hire delivery in Delivery Inspector |
| [ ] | TC-GH-01 | `TC-GH-01-03_GitHub_Organization_Membership.png` | Accepted GitHub organization membership / engineering team |
| [ ] | TC-GH-02 | `TC-GH-02-01_GitHub_Failure_Mock_Success.png` | GitHub HTTP 404 failure with sibling Mock Workspace success |
| [ ] | TC-CON-02 | `TC-CON-02-01_Mock_Workspace_Revoked.png` | Mock Workspace account / grant revoked |
| [ ] | TC-CON-02 | `TC-CON-02-02_Exit_Delivery_Revoked.png` | Successful exit delivery with observed access Revoked |
| [ ] | TC-GH-03 | `TC-GH-03-01_GitHub_Revocation_Delivery.png` | GitHub exit delivery Succeeded / Revoked |
| [ ] | TC-GH-03 | `TC-GH-03-02_GitHub_Member_Revoked.png` | GitHub People search shows account no longer a member |
| [ ] | TC-IDEM-01 | `TC-IDEM-01-01_Duplicate_Event_Ignored.png` | Duplicate deliveries suppressed: DUPLICATE_IGNORED |
| [ ] | TC-MON-01 | `TC-MON-01-01_Delivery_Inspector_Event_Details.png` | Event details and dispatch vs observed access |
| [ ] | TC-MON-03 | `TC-MON-03-01_HR_Progress_Failed_GitHub_Complete_Workspace.png` | Failed GitHub + Complete Mock Workspace |
| [ ] | TC-MON-03 | `TC-MON-03-02_HR_Offboarding_Progress_Complete.png` | Exited employee offboarding progress |

**TC-IDEM-02:** Parallel worker and uncertain retry tests passed locally with one account/grant per connector. Use the [recorded test output](../developer/evidence/2026-12-22-sprint-1-verification.md) as evidence.

## C. Evidence handling checklist

- Store screenshots in the local `test ss` folder.
- Use the filenames above so they match the Master Test Cases.
- Redact bearer tokens from API request / curl screenshots before saving.
- Do not save credential screenshots that expose demo passwords, access tokens, or refresh tokens.
- Do not claim the screenshots are part of the GitHub repository; this file is an index only.
