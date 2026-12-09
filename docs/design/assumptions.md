# Design assumptions

Design baseline is `main` at `a5b5906` on 9 December 2026. The branch `design/figma-6-pages` already pointed to that commit and was used for the design review.

## Repository contracts

| Decision | Source |
| --- | --- |
| HR owns employee records. A hire or exit commits the employee change, lifecycle event, delivery rows and audit entry together. | [Employee write path](../../backend/app/employees.py), [event and ownership contract](../../team/ba/DATA_AND_RULE_CONTRACTS.md) |
| The Sprint 1 event writers emit `employee.hired` and `employee.exited`. Role, manager, team and leave changes and inbound observations are in the schema and Sprint 2 backlog. | [Migration](../../supabase/migrations/20261208100500_init_lifecycle_hub_schema.sql), [backlog](../PROJECT_SPEC_AND_BACKLOG.md) |
| GitHub Organization and Mock Workspace are the two enabled Sprint 1 connectors. Jira Cloud Groups and Mock Payroll are seeded disabled. Mock Workspace models email and channels. Auth recovery mail is separate. | [Registry seed](../../supabase/migrations/20261208100500_init_lifecycle_hub_schema.sql), [mail capture](../../backend/app/mail_capture.py) |
| Dispatch, observed platform access and HR setup progress are separate. GitHub can report a succeeded dispatch while the invite still awaits acceptance. | [Delivery and setup endpoints](../../backend/app/routers/deliveries.py), [IT Console](../../frontend/src/ITConsole.jsx) |
| The design uses the seeded Amaya Bandara fixture (`EMP-1001`, Engineering, Software Engineer) and other synthetic examples with UTC timestamps. | [Employee test fixture](../../backend/tests/test_employees_api.py), [role fixtures](../../backend/app/profiles.py) |

## Design scope

The six screens are a design proposal for the operational workspace. The branch contains the offline design review and its specifications. Each page spec identifies the available contract and the additional work a production implementation would need.

## Review format

The browser prototype was built first and checked against the repository fixtures. The editable Figma design uses it as the visual and interaction reference. Figma returned one authorized team for file creation. The design was created there using the default project.

## Fixture and capability details

- `EMP-1001` hires as a Software Engineer on 8 December. The later role change and exit in the same record are synthetic review data. Onboarding completion is derived from observed access for the hire.
- The event-type filter lists all seven schema tokens. Hires and exits have production writers at the baseline. The review uses both enabled connectors to illustrate the planned role and team reconciliation.
- The dashboard calculates KPIs and chart buckets from the fixture. Pending tasks counts `PENDING`, `PROCESSING`, `PAUSED` and `RETRY_SCHEDULED` deliveries. An event-level status prioritizes `FAILED`, then pending states, then completed delivery. Events without matching deliveries show No deliveries.
- IT Admin can explore the six views. Other roles use scoped sample routes. A team lead sees only their direct reports. Payroll Admin sees Mock Payroll activity. Auditor views are read-only. A production implementation needs server-side authorization for new views and data projections. The fixture runs locally without hosted HR data.
- The dashboard chart and event timestamps use UTC so the event table and JSON envelope can be compared directly.

## Prototype interactions

- A single additional synthetic hire appears on resume or after 18 seconds of uninterrupted streaming. No events are read from a live system.
- Rule changes, targeted retry, and alert preferences stay in the open review session. A queued retry changes only the selected sample delivery and adds a separate sample audit entry. No connector is contacted.
- Use the header state control to switch any workspace screen among Success, Loading, Empty and Error. The profile menu switches among IT Admin, HR Manager, Team Lead, Payroll Admin and Auditor.
- The [desktop Figma prototype](https://www.figma.com/proto/jJh11GQJXFuzwnND2l5dUW/Employee-Lifecycle-Hub-UI?page-id=0%3A1&node-id=12-738&starting-point-node-id=12-738) starts on Cover and connects six views and eight task examples. Tablet and mobile use responsive frames on each workspace page, and loading, empty and error examples use desktop frames. The browser prototype supports text input, filters and JSON copying.
