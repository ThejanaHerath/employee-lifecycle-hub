# Workflow & Rules Builder

[Desktop frame](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=9-6393) · [Figma page](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=2-6) · [Prototype · Workflow & Rules Builder](prototype/index.html#rules) · [Design system](design-system.md)

**Purpose.** Let IT Admin review or edit who receives managed access and dry-run a mapping against a sample employee event.

| Region | Contents |
| --- | --- |
| Rule list | Seeded role mappings, value, target connector and enabled state on a 4-column list. |
| WHEN | Event selector used for a dry run. The connector registry supplies subscriptions. |
| IF | Match subject type `ROLE` or `TEAM` and the corresponding subject value. |
| THEN | Configure `connector_id`, `target_grant` and `is_active`. |
| Actions | Test rule opens a dry-run result. Save rule validates the values, checks duplicates and confirms the local draft. |

The builder takes 8 columns beside the rule list. At 390 px a Saved rule dropdown replaces the list above the builder. Loading has a skeleton. Empty offers New rule. Error keeps the draft and offers Retry. Success renders the mapping and a confirmation toast after save.

A saved mapping contains the existing [`access_mapping_rules` fields](../../supabase/migrations/20261208100500_init_lifecycle_hub_schema.sql). Exit uses revocation logic, and testing a rule makes no changes to grants. Dynamic rule editing and testing are design proposals for `US-22`–`US-26`.
