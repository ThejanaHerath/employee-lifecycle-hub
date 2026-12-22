# Scrum Master Progress & Governance Tracker (`team/scrum-master/PROGRESS.md`)

- **Owner:** **Janith Sathsara** (`CB016392`) — **Scrum Master (SM)**
- **Last Updated:** `2026-12-21`

> **How to Use:** Update this file as Sprint ceremonies, Jira board milestones, risk reviews, and documentation sections are completed so the whole team and AI assistants have an accurate view of Sprint health.

---

## 1. Completed So Far (`DONE`)
- [x] Established 4-member Agile role assignments (**Thejana** Dev, **Sathushka** BA, **Pasindu** QA, **Janith** SM).
- [x] Completed Sprint 1 Backlog Refinement splitting coarse draft items into **47 atomic micro-stories (`US-01` – `US-47`, 94 total draft points)** with **17 stories (`40` pts)** committed to Sprint 1 (`8 Dec – 21 Dec 2026`).
- [x] Distributed 3-page visual **Sprint 1 Team Roadmap & Member Action Guide PDF** (`Sprint_1_Team_Roadmap.pdf`).
- [x] Audited existing Jira site (`https://t12thejana.atlassian.net`) and identified that `EDELP` currently uses a `simple` Kanban board without Sprints enabled.

---

## 2. Sprint 1 Scrum Master Action Checklist (Due Before 21 Dec 2026)

### Jira & Backlog Governance (Target: 8–9 Dec 2026)
- [ ] Capture **"Before Backlog Refinement"** screenshot of existing `EDELP` backlog on `t12thejana.atlassian.net` for Section `1.5` of the Sprint 1 Report.
- [ ] Agree on the new **Jira Scrum Project** key with the team (with **Sprints** and **Story Point Estimation** enabled!), populate all 47 stories (`US-01`–`US-47`), move `US-01`–`US-17` (40 pts) into **Sprint 1 (`8 Dec – 21 Dec`)**, and click **Start Sprint** immediately so the **Burndown Chart** tracks from Day 1.
- [ ] Capture **"After Backlog Refinement"** screenshot of the started Sprint 1 Scrum board.

### Ceremonies & Logs (Target: 8–19 Dec 2026)
- [ ] Record **Meeting Minutes #1** (Sprint 1 Planning & Backlog Refinement) in `meeting minutes TEMPLATE(1).doc` and summarize in `STANDUPS_AND_MINUTES.md`.
- [ ] Log Daily Standups across Sprint 1 (`STANDUPS_AND_MINUTES.md`) and remind teammates to move Jira cards daily (`To Do -> In Progress -> Done`).
- [ ] Record **Meeting Minutes #2** (Mid-Sprint Review / Blocker Check around 14–15 Dec) in `meeting minutes TEMPLATE(1).doc`.
- [ ] Facilitate **Sprint 1 Retrospective** on 19–20 Dec and record *What Went Well / Challenges / Sprint 2 Improvements*.

### Sprint 1 Report Assembly (`Sprint_1_Documentation_Template(2).docx` — Freeze Draft by 19 Dec)
- [ ] **Section 1 (Planning & Backlog):** Sprint Goal, Product Backlog Overview, Sprint 1 Backlog, Rationale, Refinement screenshots.
- [ ] **Section 2 (Execution & Implementation):** Story Implementation Table (with Thejana), Wireframes & UML/ERD PNGs (from Sathushka), Code/UI screenshots (from Thejana), Manual & API Test results + Bug summary (from Pasindu).
- [ ] **Section 3 (Review & Monitoring):** Daily Scrum Records, Jira Burndown Chart + commentary, Sprint Review Summary, Slide-11 User Story Spec tables (from Sathushka), Risk Registry.
- [ ] **Section 4 (Enhancements):** Sprint 1 Retrospective, Team Contribution Table, Tool screenshots (Jira, GitHub `team/` commits, Supabase, Draw.io, Postman).

---

## 3. Sprint 2 & Final Solution Report PM Deliverables (After 21 Dec 2026)
- [ ] Start & track Sprint 2 (`US-18`–`US-47`) on Jira Scrum board + Sprint 2 Standups, Minutes, Burndown, and Retrospective.
- [ ] Coordinate completed `Group Work Evaluation Matrix.docx` across all 4 members.
- [ ] Produce Final Solution Report **Work Breakdown Structure (WBS Figure)**, **Risk Assessment Appendix**, and **Fixed vs. Variable Cost Model Appendix** (comparing FastAPI + Supabase Outbox vs. Microservices + Managed Kafka/RabbitMQ).

---

## 4. Active Risk & Blocker Register

| Risk ID | Description | Likelihood / Impact | Mitigation Strategy | Owner & Status |
| :---: | :--- | :---: | :--- | :---: |
| `RSK-01` | Sole Developer bottleneck across 17 Sprint 1 stories | Medium / High | Use Supabase Auth for `US-01..05`, unified `BaseConnector`, and Codex + `AGENTS.md` automation while BA/QA/SM own all design, testing, and report tasks | Janith & Thejana · `MONITORING` |
| `RSK-02` | Flat/broken Jira Burndown Chart if cards are updated only at sprint end | Medium / Medium | Start Scrum Sprint on Day 1 and verify card movement at every Daily Standup | Janith · `ACTION_TODAY` |
| `RSK-03` | GitHub API rate limits or token leaks on public repository | Low / High | Use dedicated GitHub Education Test Org, reuse 2–3 test accounts, keep `GITHUB_ORG_TOKEN` strictly in git-ignored `backend/.env` | Thejana & Pasindu · `MITIGATED` |
| `RSK-04` | Jira Cloud Free 10-seat cap & locked per-project custom roles in Sprint 2 | Medium / Medium | Target Jira REST API v3 **User Groups** (`POST`/`DELETE /rest/api/3/group/user`) and revoke group access on `employee.exited` | Thejana & Sathushka · `MITIGATED` |

---

## 5. Scrum Master Activity Log
- **`2026-12-08`:** Initialized `team/scrum-master/` workspace, Sprint 1 governance checklist, and initial Risk Register (`RSK-01`..`RSK-04`).
- **`2026-12-21`:** Transitioned the final 10 Sprint 1 items (`ELH-24..26`, `ELH-59`, `ELH-63`, `ELH-76`, `ELH-80`, `ELH-83`, `ELH-86`, `ELH-87`) to `Done` and formally **completed `ELH Sprint 1` (ID `38`)** in Jira (`completeDate: 2026-12-21T09:53:50.770Z`) with **50/50 items Done** (`17/17` Stories · `40/40` Story Points burned · `29/29` Sub-tasks · `4/4` Bugs).
