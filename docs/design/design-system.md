# Design System

[Figma · Design System](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=2-2) · [Figma · Cover](https://www.figma.com/design/jJh11GQJXFuzwnND2l5dUW?node-id=0-1) · [Prototype · Design System](prototype/index.html#design-system) · [Cover](prototype/index.html#cover) · [Authoring access](assumptions.md#review-format)

Figma contains 80 local variables in four collections, 10 text styles, a 12-column desktop grid style, 35 variants in eight component sets and the Lucide icons used on the screens. Color variables alias the repository palette. Figma uses the closest named Inter weight for the variable weights in CSS.

The browser prototype shares named [CSS tokens](prototype/design-system.css) and [component templates](prototype/design-system.js) across the six workspace pages. The catalog shows the components at their actual sizes.

| Foundation | Values |
| --- | --- |
| Primary | `#E4F2EC` tint, `#5E9485` supporting chart series, `#167260` primary series, `#0B6255` controls, `#084C42` hover |
| Neutral | `#FFFFFF`, `#F5F8F7`, `#EDF3F0`, `#E0E9E5`, `#CFDBD6`, `#798D86`, `#566A63`, `#344B44`, `#162822` |
| Status backgrounds and text | Success `#E8F5ED` / `#176344`, warning `#FFF2DA` / `#784A0B`, error `#FDEDEB` / `#9C302D`, info `#EAF2FF` / `#23558D` |
| Typography | Inter variable, 12 / 14 / 16 / 18 / 20 / 24 / 32 / 40 / 48 px. Body 400, control labels 650, headings 680–700. KPI figures 740 and brand text 750. Event IDs and envelopes use system monospace. |
| Spacing | 8 / 16 / 24 / 32 / 40 / 48 / 56 / 64 px. Use 4 px in compact controls and 12 px for table-row vertical padding. |
| Radius | Controls 8 px, notices 12 px, cards and dialogs 16 px, badge and avatar pills 999 px. |
| Desktop 1440 px | 248 px rail, 64 px top bar, 32 px content inset, 12 columns, 24 px gutters. Main content is 1128 px wide. |
| Tablet 1024 px | 72 px icon rail, 24 px inset, 8 columns and 24 px gutters. |
| Mobile 390 px | 288 px maximum overlay nav, 16 px inset, 4 columns and 16 px gutters. Primary controls are at least 44 px high. |
| Icons | Lucide. 18 px navigation, 20 px default, 16–17 px control icons, 24 px brand mark. |

| Component | Variants and behavior |
| --- | --- |
| Button and link | Primary, secondary, ghost, destructive, icon-only, disabled and keyboard focus. Text labels name each action. |
| Input and dropdown | Labelled search, text and select with placeholder, focus and input validation. |
| Tables and badges | Row links, muted metadata, written status labels and distinct status tones. Mobile rows retain column labels. |
| Cards | Standard, metric, chart, connector, timeline and state. Cards use consistent surface, border and padding tokens. |
| Sidebar and top bar | Default and active nav, desktop label rail, tablet icon rail and mobile overlay. Breadcrumb points to current location. |
| Tabs | Default and active state with text and underline. |
| Modal, drawer and toast | Confirmation modal 528 px maximum. Inspector is 480 px on desktop, full width on mobile. Toast is announced with live status. |
| Empty, loading, error and success | Icon and recovery action for empty data, reduced-motion-aware skeleton, retryable error and populated success. |

Use 4.5:1 minimum contrast for normal text. Input boundaries and the 2 px blue focus ring target 3:1. Status remains readable without color. The CSS Grid and Flexbox layouts define the browser equivalent of stack and fill behavior. Structural elements have inspectable names such as `Sidebar / Nav item / Active`, `Table / Live lifecycle events` and `Card / Connector`.

## Review verification

On 9 December 2026, Chromium rendered all 72 workspace page, width and state combinations plus Cover and Design System at each width. Layout checks found no horizontal overflow. Automated axe checks of populated desktop and mobile pages and the JSON drawer returned no violations in the selected WCAG A and AA rules.

The primary button contrast is 7.26:1. Neutral body text on white is 15.43:1 and muted text on the workspace background is 5.40:1. Status text on its tint ranges from 6.43:1 to 6.81:1. The focus outline on the workspace background is 4.90:1.

Keyboard and browser checks covered navigation, search and filters, event JSON and copy, focus return, employee history, targeted retry with the original audit entry preserved, rule tests and saving, alert preferences and role-specific navigation.

## Figma verification

On 10 December 2026, all 45 native design frames were checked for their intended dimensions, component instances and Auto Layout. The check covered Success at 1440, 1024 and 390 px for each workspace page, Loading, Empty and Error at 1440 px, eight task examples, and Cover. The primary and status color pairs met 4.5:1 and the focus and field boundaries met 3:1. Visual review also verified the timeline and workflow sequence connectors.

The desktop flow starts on Cover and reaches all six workspace pages and every task example. All 189 click reactions were verified on the saved nodes.
