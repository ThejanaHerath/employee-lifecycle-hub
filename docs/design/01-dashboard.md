# Dashboard

[Desktop frame](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=7-131) · [Figma page](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=2-3) · [Prototype · Dashboard](prototype/index.html#dashboard) · [Design system](design-system.md)

**Purpose.** Help HR and IT identify recent lifecycle changes, unfinished work and unhealthy delivery paths. Team leads see only direct reports. Payroll Admin sees Mock Payroll activity only.

| Region | Layout and components | Interaction |
| --- | --- | --- |
| Header | Page heading and date range select | Select Last 7 days or Today. Counts, series and recent events use the same dates. |
| KPIs | Three 4-column metric cards at 1440 px | Hires and Exits count matching lifecycle events. Pending tasks count unfinished delivery rows. |
| Overview | Event volume chart spans 8 columns. System health spans 4. | Open the connector inventory from health. Hero counts and chart use UTC date boundaries. |
| Recent events | 12-column table with readable status badges | Open an event as IT Admin or the permitted employee timeline as HR, Auditor or team lead. |

Desktop and 1024 px use the split chart and health cards. At 390 px metrics, chart and health stack and recent events become rows with inline column labels.

Loading shows a skeleton. Empty shows how to recover sample data. Error provides Retry. Success shows counts, chart, health and the current event list. Preserve the selected date range across recoverable errors.

[Health endpoint](../../backend/app/main.py) exposes an API liveness signal. Queue health, role-scoped aggregation and the date-range endpoint are proposed.
