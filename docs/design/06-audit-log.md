# Audit Log & Notifications

[Desktop frame](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=9-9852) · [Figma page](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=2-8) · [Prototype · Audit Log & Notifications](prototype/index.html#audit) · [Design system](design-system.md)

**Purpose.** Trace immutable access history, triage terminal delivery failures and choose which alerts are shown.

Audit history, Failed deliveries and Alert settings share a 12-column layout with tabs. History shows timestamp, actor, action, target and outcome. The mobile view uses compact rows with labelled fields. The details drawer displays identifiers and history context.

- Search history by action, employee, actor or connector. Select a row for detail. Auditor access is read-only.
- IT Admin can review terminal `FAILED` rows and confirm a targeted retry in a modal. The simulation queues one delivery and adds a new history entry. The original entry stays intact.
- Alert settings offers local in-app preferences for failure, pause and access drift. Save confirms the preference in a toast.

Loading uses a skeleton. Empty distinguishes no failures or no matching history. Error offers Retry. Success shows history, failure details or saved settings.

[Audit rows and immutable trigger](../../supabase/migrations/20261208100500_init_lifecycle_hub_schema.sql) are available in the schema. Screens and targeted retry correspond to `US-34`, `US-38` and `US-39`. In-app alert preferences are a design assumption.
