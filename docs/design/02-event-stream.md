# Live Event Stream

[Desktop frame](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=9-1606) · [Figma page](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=2-4) · [Prototype · Live Event Stream](prototype/index.html#events) · [Design system](design-system.md)

**Purpose.** Let IT Admins identify an event and determine which connector deliveries need attention. Keep the event envelope, request dispatch and observed platform access independently readable.

The 12-column table has keyword search, event type, delivery status and connector filters. Table columns are Event, Employee, Source, Occurred (UTC) and Delivery. A 480 px inspector contains Summary and Payload JSON tabs. At 390 px the filters wrap, rows become compact cards and the inspector fills the screen.

- Search event type, event ID, employee name or employee code. Connector-filtered status reflects only that connector's delivery rows.
- Pause freezes incoming updates without clearing selection or filters. Resume applies the staged sample updates. Pagination preserves filter selections.
- Open a row for the envelope and per-connector outcomes. Copy the fixture JSON or follow the employee timeline. Escape closes the inspector and restores focus.

Loading uses a skeleton. Empty distinguishes a clearable search from an empty stream. Error offers Retry. Success shows a populated list and the current streaming state.

[Delivery inspector API](../../backend/app/routers/deliveries.py) returns a paginated delivery stream with the `v1.0` event envelope. Production needs event-based pagination that can also show lifecycle events with zero deliveries and a defined polling/cursor strategy.
