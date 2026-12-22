# Sprint 1 — Developer verification (22 December 2026)

**Project:** Employee Lifecycle Hub · Surge Global Scenario 04 · COMP50074  
**Executed by:** Developer (Thejana / Codex-assisted), not attributed to QA owner.  
**Tested base:** `1ab1f426e7960794a6720c1c86f59b5838c25eab` (main), plus the strengthened assertions in `backend/tests/test_outbox_api.py` in this commit. No application logic or migrations changed.

## Result and scope

- Backend: **51 passed, 0 failed, 0 skipped**, 11.51 seconds, rerun after adding idempotency assertions (Python 3.12.16, pytest 9.0.2, pinned repository requirements; one Starlette TestClient/httpx deprecation warning).
- Database: **isolated PostgreSQL 16.2**, bound to loopback, fresh test database per integration case using both repository migrations; local synthetic auth. Hosted Supabase uses PostgreSQL 17 and was not accessed or modified. This verification exercised real PostgreSQL transactions, not SQLite. The GitHub HTTP transport in automated tests was mocked; prior live QA recorded actual sandbox membership and revocation.
- Frontend: locked dependencies via `npm ci --ignore-scripts --no-audit --no-fund`; Vite production build successful (2,284 modules, 3.46 s). Component regression: 3/3 PASS using the real HireWizard with a JSDOM synthetic response, no network writes.
- With the original 33 scoped QA passes, the three remaining partial/pending cases now have passing evidence, yielding 36/36 recorded cases with scope stated explicitly. This does not mean 36 cases were independently rerun against the hosted system in this session. QA/PO acceptance and screenshot delivery are separate.

## Remaining case verification

| Case | Executed test(s) | Observed result |
|---|---|---|
| TC-HR-01 / US-06 | `test_tc_hr_01_hire_commits_employee_event_deliveries_and_audit` | HTTP 201; ACTIVE, Seq v1; exactly 1 employee, 1 v1.0 event, 2 subscribed PENDING deliveries, 1 audit row; envelope, idempotency key, event/delivery linkage and actor checked. PASS. |
| TC-HR-04 / US-06 | `test_tc_hr_04_database_errors_rollback_every_write` (lifecycle_events, event_deliveries, audit_logs) | Three individually injected CHECK constraint failures; HTTP 500 sanitized; zero rows in employees, lifecycle_events, event_deliveries and audit_logs in each fixture. PASS (3/3 variants). |
| TC-IDEM-02 / US-15 | `test_tc_idem_01_02_skip_locked_parallel_workers_and_duplicate_api`, `test_tc_idem_02_uncertain_external_write_reconciles_before_retry` | Held delivery row lock and concurrent workers; duplicate API response DUPLICATE_IGNORED; one mocked GitHub PUT, exactly one grant and one distinct account reference per connector. Uncertain successful external write returned timeout; RETRY_SCHEDULED then SUCCEEDED on attempt 2 without second PUT. More parallel work left both successes unchanged. PASS. |
| TC-HR-03 (extra assertions) | `test_tc_hr_03_invalid_hire_fields_write_nothing` | Missing role, invalid email, malformed GitHub username, nonexistent manager UUID: 422, zero writes in all 4 tables. PASS. |

## Bug regression evidence

| Defect | Developer result | Formal status |
|---|---|---|
| BUG-001 | Full suite rechecked timeout regression, passed. | Previously VERIFIED_CLOSED |
| BUG-002 | HireWizard rendered required native role/team selects with exactly seeded option sets, no role/team text inputs or datalists; invalid role cannot pass native validation. PASS (component). | Existing FIXED_READY_FOR_RETEST; QA owner closure required |
| BUG-003 | Seq v1 rendered as code.seq-pill; no raw backticks in hint. PASS (component). | Existing FIXED_READY_FOR_RETEST; QA owner closure required |
| BUG-004 | UI requests managers_only and excludes exited/regular employees. Backend test verifies filtered list, HTTP 422 for non-manager/exited manager, valid manager accepted; no invalid writes. PASS (component + PostgreSQL). | Existing FIXED_READY_FOR_RETEST; QA owner closure required |

No new application fixes required. The component harness is supplied as [2026-12-22-hire-wizard-regression.mjs](2026-12-22-hire-wizard-regression.mjs). It tests a synthetic DOM and is not a hosted browser or visual screenshot test. Earlier known US-05 login-card shortcut removal is outside this verification; authenticated change-password API tests passed, but the changed entry point should retain BA/PO review.

## Reproduction

In a disposable checkout, start a local-only PostgreSQL test server as a database admin; the integration fixture creates and drops isolated databases. Never point these tests at production. Run from backend with pinned dependencies:

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements-dev.txt
# Set HR_TEST_DATABASE_URL to your disposable loopback admin connection.
python -m pytest -v --tb=short
```

From frontend run `npm ci --ignore-scripts --no-audit --no-fund`, `npm run build`. For the JSDOM component regression, in a disposable checkout only, install `npm install --no-save --package-lock=false --ignore-scripts jsdom@27.0.1`, copy the evidence harness to `frontend/.verify-hire-wizard.mjs`, then execute `node .verify-hire-wizard.mjs` from frontend. No real credentials are required. The additional package was not added to the project manifest or lockfile.

## Captured final execution output

The following is the actual final pytest output with local path headers and warning stack path omitted. See test names and status lines directly.

```text
tests/test_auth_api.py::test_tc_auth_01_sign_in_uses_profile_for_all_six_roles[hr@surge-demo.test-Nadeesha Perera-HR] PASSED [  1%]
tests/test_auth_api.py::test_tc_auth_01_sign_in_uses_profile_for_all_six_roles[it@surge-demo.test-Kavindu Silva-IT_ADMIN] PASSED [  3%]
tests/test_auth_api.py::test_tc_auth_01_sign_in_uses_profile_for_all_six_roles[auditor@surge-demo.test-Dilani Fernando-AUDITOR] PASSED [  5%]
tests/test_auth_api.py::test_tc_auth_01_sign_in_uses_profile_for_all_six_roles[manager@surge-demo.test-Roshan Jayawardena-MANAGER] PASSED [  7%]
tests/test_auth_api.py::test_tc_auth_01_sign_in_uses_profile_for_all_six_roles[employee@surge-demo.test-Amaya Bandara-EMPLOYEE] PASSED [  9%]
tests/test_auth_api.py::test_tc_auth_01_sign_in_uses_profile_for_all_six_roles[payroll@surge-demo.test-Chaminda Rajapakse-PAYROLL_ADMIN] PASSED [ 11%]
tests/test_auth_api.py::test_tc_auth_02_invalid_credentials_do_not_enumerate_accounts PASSED [ 13%]
tests/test_auth_api.py::test_tc_auth_03_missing_or_invalid_bearer_is_denied PASSED [ 15%]
tests/test_auth_api.py::test_tc_auth_04_signed_out_session_cannot_be_reused PASSED [ 17%]
tests/test_auth_api.py::test_tc_auth_05_captures_reset_without_returning_or_logging_credential PASSED [ 19%]
tests/test_auth_api.py::test_tc_auth_06_known_and_unknown_email_receive_identical_confirmation PASSED [ 21%]
tests/test_auth_api.py::test_tc_auth_07_rate_limit_applies_without_account_lookup PASSED [ 23%]
tests/test_auth_api.py::test_tc_auth_08_reset_is_bound_to_account_and_revokes_its_sessions PASSED [ 25%]
tests/test_auth_api.py::test_tc_auth_09_expired_reset_link_is_rejected PASSED [ 27%]
tests/test_auth_api.py::test_tc_auth_10_reset_link_is_single_use PASSED  [ 29%]
tests/test_auth_api.py::test_tc_auth_11_reset_rejects_old_password_and_redacts_validation_errors PASSED [ 31%]
tests/test_auth_api.py::test_tc_auth_12_change_flow_can_sign_in_then_verify_current_password PASSED [ 33%]
tests/test_auth_api.py::test_tc_auth_13_password_change_invalidates_old_credentials PASSED [ 35%]
tests/test_auth_api.py::test_tc_auth_14_wrong_current_password_leaves_credentials_unchanged PASSED [ 37%]
tests/test_auth_api.py::test_tc_auth_15_unauthenticated_password_change_is_denied PASSED [ 39%]
tests/test_employees_api.py::test_tc_hr_01_hire_commits_employee_event_deliveries_and_audit PASSED [ 41%]
tests/test_employees_api.py::test_tc_hr_02_duplicate_email_conflicts_without_writing PASSED [ 43%]
tests/test_employees_api.py::test_tc_hr_02_concurrent_duplicate_email_only_commits_one_hire PASSED [ 45%]
tests/test_employees_api.py::test_tc_hr_03_invalid_hire_fields_write_nothing PASSED [ 47%]
tests/test_employees_api.py::test_tc_hr_04_database_errors_rollback_every_write[lifecycle_events] PASSED [ 49%]
tests/test_employees_api.py::test_tc_hr_04_database_errors_rollback_every_write[event_deliveries] PASSED [ 50%]
tests/test_employees_api.py::test_tc_hr_04_database_errors_rollback_every_write[audit_logs] PASSED [ 52%]
tests/test_employees_api.py::test_tc_hr_05_non_hr_cannot_hire PASSED     [ 54%]
tests/test_employees_api.py::test_tc_hr_06_directory_searches_name_and_email_with_stable_pages PASSED [ 56%]
tests/test_employees_api.py::test_tc_hr_07_non_hr_cannot_list_read_or_exit_employees PASSED [ 58%]
tests/test_employees_api.py::test_tc_hr_08_detail_shows_authoritative_fields_version_and_manager PASSED [ 60%]
tests/test_employees_api.py::test_bug_004_only_active_managers_are_listed_and_accepted_as_manager PASSED [ 62%]
tests/test_employees_api.py::test_tc_hr_09_exit_commits_new_version_event_deliveries_and_audit PASSED [ 64%]
tests/test_employees_api.py::test_tc_hr_09_exit_late_failure_leaves_prior_employee_state PASSED [ 66%]
tests/test_employees_api.py::test_tc_hr_10_overlapping_exits_commit_once PASSED [ 68%]
tests/test_outbox_api.py::test_tc_cfg_01_connector_registry_and_it_rbac PASSED [ 70%]
tests/test_outbox_api.py::test_tc_con_01_02_mock_account_is_granted_and_deactivated PASSED [ 72%]
tests/test_outbox_api.py::test_tc_gh_01_03_pending_invite_becomes_active_then_revokes PASSED [ 74%]
tests/test_outbox_api.py::test_tc_gh_02_missing_handle_synthetic_email_and_missing_config_are_clean PASSED [ 76%]
tests/test_outbox_api.py::test_tc_gh_email_invite_and_cancellation_are_org_scoped PASSED [ 78%]
tests/test_outbox_api.py::test_tc_idem_01_02_skip_locked_parallel_workers_and_duplicate_api PASSED [ 80%]
tests/test_outbox_api.py::test_tc_idem_02_uncertain_external_write_reconciles_before_retry PASSED [ 82%]
tests/test_outbox_api.py::test_delayed_and_replayed_hires_cannot_restore_access PASSED [ 84%]
tests/test_outbox_api.py::test_tc_mon_01_02_inspector_separates_access_and_sanitizes_old_errors PASSED [ 86%]
tests/test_outbox_api.py::test_tc_mon_03_hr_badges_move_from_queued_to_terminal_statuses PASSED [ 88%]
tests/test_supabase_auth.py::test_uvicorn_can_start_a_psycopg_compatible_loop PASSED [ 90%]
tests/test_supabase_auth.py::test_live_role_checks_go_through_auth_and_active_database_session PASSED [ 92%]
tests/test_supabase_auth.py::test_hosted_sign_in_revokes_session_when_profile_database_times_out PASSED [ 94%]
tests/test_supabase_auth.py::test_hosted_pkce_reset_only_accepts_recovery_codes[recovery] PASSED [ 96%]
tests/test_supabase_auth.py::test_hosted_pkce_reset_only_accepts_recovery_codes[oauth] PASSED [ 98%]
tests/test_supabase_auth.py::test_capture_uses_admin_link_generation_without_sending_email PASSED [100%]
======================== 51 passed, 1 warning in 11.51s ========================
```

Component regression stdout:

```text
PASS BUG-003: Seq v1 styled code badge, no raw backticks
PASS BUG-002: role/team native required selects; allowed mapping options only; invalid value cannot pass native form validation
PASS BUG-004: component requests managers_only and excludes exited manager and regular employee
3 component regression checks passed; no external calls or hire submitted
```
