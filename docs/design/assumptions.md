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

The six screens are a design proposal for the operational workspace. The branch contains review materials and does not change the running portal or its API. Each page spec identifies the available contract and the additional work a production implementation would need.

## Review format

The Figma connector was unavailable in this session, and the Figma workspace redirected to sign-in. A standards-based browser prototype is the review copy. The page documents specify the layout, components, states and interaction behavior for a later native design file.
