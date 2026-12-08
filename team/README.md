# Team Progress & Multi-Agent Coordination Hub (`team/`)

This folder gives each of the 4 team members **their own isolated Markdown workspace** so everyone can update progress without Git merge conflicts, and so **any AI agent (Codex, Antigravity, Copilot, Cursor)** can instantly understand what is completed, what is blocked, and what remains to be done.

## Folder Ownership (Edit Your Own Folder to Avoid Merge Conflicts)

| Role | Owner | Primary Progress File | Supporting Files |
| :--- | :--- | :--- | :--- |
| **Master Rollup** | All / AI Agents | [`team/PROJECT_STATUS.md`](./PROJECT_STATUS.md) | End-to-end story pipeline (`Spec -> Dev -> QA -> Accepted`) |
| **Developer** | **Thejana Herath** (`CB017303`) | [`team/developer/PROGRESS.md`](./developer/PROGRESS.md) | [`ARCHITECTURE_DECISIONS.md`](./developer/ARCHITECTURE_DECISIONS.md) |
| **Business Analyst** | **Pasindu Yatiwella** (`CB018860`) | [`team/ba/PROGRESS.md`](./ba/PROGRESS.md) | [`DATA_AND_RULE_CONTRACTS.md`](./ba/DATA_AND_RULE_CONTRACTS.md), [`diagrams/`](./ba/diagrams/) |
| **Quality Assurance** | **Sathushka Weerakoon** (`CB017304`) | [`team/qa/PROGRESS.md`](./qa/PROGRESS.md) | [`BUGS_AND_DEFECTS.md`](./qa/BUGS_AND_DEFECTS.md) |
| **Scrum Master** | **Janith Sathsara** (`CB016392`) | [`team/scrum-master/PROGRESS.md`](./scrum-master/PROGRESS.md) | [`STANDUPS_AND_MINUTES.md`](./scrum-master/STANDUPS_AND_MINUTES.md) |

## How Team Members Update Their Files (Even Without Installing Code Tools)
1. **Directly on GitHub.com (Fastest for BA, QA & Scrum Master):**
   - Open your folder on GitHub (`team/ba/`, `team/qa/`, or `team/scrum-master/`), click the **Pencil icon (`Edit this file`)**, change `- [ ]` to `- [x]`, add a dated note under `Activity Log`, and click **Commit changes** (use a message like `docs(qa): mark TC-AUTH-01 to 04 prepared`).
   - Every commit on GitHub also counts as verified version-control collaboration evidence for `COMP50074`!
2. **With Codex / Antigravity:**
   - Whenever an AI agent finishes coding, testing, or documenting a story, `AGENTS.md` instructs it to update the relevant `team/<role>/PROGRESS.md` and `team/PROJECT_STATUS.md` automatically.

## Status Tags Used Across Trackers
- `[ ]` — Not started (`TODO`)
- `[~]` — Currently being worked on (`IN_PROGRESS`)
- `[x]` — Completed (`DONE`)
- `[!]` — Blocked / Needs attention (`BLOCKED`)
