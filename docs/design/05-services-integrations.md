# Services & Integrations

[Desktop frame](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=9-8056) · [Figma page](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=2-7) · [Prototype · Services & Integrations](prototype/index.html#integrations) · [Design system](design-system.md)

**Purpose.** Show who creates employee lifecycle events, what dispatches them and which configured integrations consume them.

The flow card represents HR records, Lifecycle outbox and connectors. The connector grid uses two cards per row at 1440 px and 1024 px. At 390 px the flow and connector cards stack. Each card shows the connector name, kind, registry status, latest activity and subscription count.

- GitHub Organization (`github_org`, REAL) and Mock Workspace (`mock_workspace`, MOCK) are seeded enabled. Mock Workspace represents email and channels.
- Jira Cloud Groups (`jira_cloud`, REAL) and Mock Payroll (`mock_payroll`, MOCK) are seeded disabled. Disabled integrations show no activity.
- Connector details show the exact registry name, identifier and subscribed event names. IT can open the live stream filtered by connector. Payroll Admin's review view is restricted to Mock Payroll.

Loading uses a skeleton. Empty indicates that no connectors are available. Error offers Retry. Success shows the registry cards and producer-to-consumer flow.

The current [connector list route](../../backend/app/routers/connectors.py) is IT-only. Latest activity and a restricted Payroll Admin projection need a production API contract.
