# Employee Lifecycle Timeline

[Desktop frame](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=9-5022) · [Figma page](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=2-5) · [Prototype · Employee Lifecycle Timeline](prototype/index.html#timeline) · [Design system](design-system.md)

**Purpose.** Explain the sequence of changes for one employee and whether connector work finished. Use the current authoritative profile and preserve the historical order.

The header selects an employee. A full-width identity card precedes an 8-column activity list and a 4-column platform access panel. At 390 px, profile fields wrap and platform access follows activity. Timeline cards use an icon, milestone name, time, event token and an optional outcome badge.

- Follow the Amaya Bandara `EMP-1001` example from hire through verified onboarding, role change and exit. Onboarding completion is a milestone derived from the hire deliveries and their observed grants.
- IT Admin can open the source event or use Inspect failure on a delivery issue. HR sees setup progress. Team leads see timeline data only for direct reports. Auditors see read-only history.
- Latest observed platform access and the dispatch result remain separate. A failed exit delivery may leave a grant active until reconciliation succeeds.

Loading displays a skeleton. Empty labels an employee without recorded events. Error offers Retry. Success shows employee identity, chronological milestones and platform access.

[Employee routes](../../backend/app/routers/employees.py) and [setup progress](../../backend/app/routers/deliveries.py) are available to HR. A role-scoped history endpoint and extended lifecycle writes are planned.
