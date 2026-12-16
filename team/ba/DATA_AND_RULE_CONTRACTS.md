# Canonical Data, Event & Ownership Contracts (`DATA_AND_RULE_CONTRACTS.md`)

> **AI Agent & QA Reference:** Treat this document as the frozen business contract between **Sathushka (BA)**, **Thejana (Developer)**, and **Pasindu (QA)**. Do not rename fields or alter status enums without recording an update here.

## 1. Canonical Employee Record (`public.employees`)
- **HR-Owned Authoritative Fields:** `employee_code` (`EMP-1001`...), `full_name`, `work_email` (unique), `job_role`, `department_team`, `manager_id`, `is_manager` (`boolean`, default `false`; only `true` active records appear in the Manager picker and are accepted as `manager_id`), `employment_status` (`ACTIVE` | `ON_LEAVE` | `EXITED`), `start_date`, `leave_start_date`, `exit_date`, `sequence_version` (starts at `1`, increments `+1` on every HR lifecycle change).
- **Platform Correlation Identifiers:** `github_username` (optional GitHub handle for `github_org` team invites), `jira_account_id` (optional Atlassian account ID/email correlation for Sprint 2 `jira_cloud`).

## 2. Versioned Lifecycle Event Envelope (`v1.0`)
Every event stored in `public.lifecycle_events` and displayed in the IT Admin Delivery Inspector follows this structure:

```json
{
  "event_id": "uuid-v4",
  "event_type": "employee.hired",
  "schema_version": "1.0",
  "sequence_version": 1,
  "occurred_at": "2026-12-12T09:30:00Z",
  "employee_id": "uuid-v4",
  "idempotency_key": "emp:<employee_id>:seq:1:employee.hired",
  "actor_user_id": "uuid-v4",
  "payload": {
    "employee_code": "EMP-1001",
    "work_email": "amaya@surge-demo.test",
    "github_username": "amaya-test-dev",
    "job_role": "Software Engineer",
    "department_team": "Engineering",
    "previous": null,
    "current": {
      "employment_status": "ACTIVE",
      "job_role": "Software Engineer",
      "department_team": "Engineering"
    }
  }
}
```

**Supported `event_type` Values:**
- Sprint 1: `employee.hired`, `employee.exited`
- Sprint 2: `employee.role_changed`, `employee.manager_changed`, `employee.team_moved`, `employee.leave_started`, `platform.inbound_observation`

## 3. Seeded Role-to-Access Mapping Rules (Sprint 1 Baseline)

| Subject Type | Subject Value | Target Connector | Target Grant |
| :--- | :--- | :--- | :--- |
| `ROLE` | `Software Engineer` | `github_org` | `engineering` *(GitHub Team)* |
| `ROLE` | `Software Engineer` | `mock_workspace` | `workspace:engineering` |
| `ROLE` | `QA Engineer` | `github_org` | `qa` *(GitHub Team)* |
| `ROLE` | `QA Engineer` | `mock_workspace` | `workspace:qa` |
| `ROLE` | `Product Manager` | `github_org` | `product` *(GitHub Team)* |
| `ROLE` | `Product Manager` | `mock_workspace` | `workspace:product` |

*(Sprint 2 adds dynamic `ROLE` and `TEAM` rules across `jira_cloud` user groups such as `jira-developers` and `jira-qa`.)*

## 4. Field-Ownership & Inbound Drift Rules (For `US-36` & `US-37`)
- **Hub / HR Owns:** `full_name`, `work_email`, `job_role`, `department_team`, `manager_id`, `employment_status`, and desired role/team access entitlements. An inbound platform webhook attempting to mutate an HR-owned field MUST be **rejected** and logged in `public.audit_logs`.
- **Connected Platform Owns:** `observed_state` / actual external membership status (e.g., `PENDING_INVITE` -> `ACTIVE` when a user accepts a GitHub invite, or an unauthorized out-of-band membership addition/removal). When `observed_state` diverges from hub-desired state, set `access_grants.has_drift = true` for IT Admin review (`US-37`).
