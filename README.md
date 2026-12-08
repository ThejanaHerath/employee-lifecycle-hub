# Event-Driven Employee Lifecycle Hub

**Scenario 04 — Surge Global (COMP50074 Group Project)**

Make one employee record the Single Source of Truth, publish every lifecycle change as a versioned event, and let connected real and mock platforms create, update, and revoke access automatically.

## Tech Stack
- **Frontend:** React (JavaScript + Vite) + Tailwind CSS + Supabase Auth Client (Netlify-ready)
- **Backend:** Python FastAPI + Async Outbox Event Worker + httpx
- **Database & Auth:** Supabase PostgreSQL 17 (p-south-1) + Supabase Auth (JWT + RBAC)
- **Connectors:**
  - **Real Connectors:** GitHub Organization REST API (Sprint 1) & Jira Cloud REST API v3 (Sprint 2)
  - **Sandbox Connectors:** Mock Workspace (Sprint 1) & Mock Payroll (Sprint 2)

## Repository Structure
- rontend/ — React (Vite JS) role-scoped web portal (HR, IT Admin, Auditor, Manager, Employee, Payroll Admin)
- ackend/ — Python FastAPI REST API, Transactional Outbox dispatcher, and platform connectors
- supabase/migrations/ — Declarative/versioned PostgreSQL schema & Row-Level Security (RLS) migrations

## Team
- **Thejana Herath (CB017303)** — Developer
- **Pasindu Yatiwella (CB018860)** — Business Analyst (BA)
- **Sathushka Weerakoon (CB017304)** — Quality Assurance (QA)
- **Janith Sathsara (CB016392)** — Scrum Master (SM)