# Architecture Decision Records (`ARCHITECTURE_DECISIONS.md`)

This file documents key architectural choices and alternative comparisons for both AI coding agents and the **30% Solution Report** (*"Comparison of at least two alternatives and justification for the proposed solution"*).

## ADR-01: Modular FastAPI Monolith + PostgreSQL Transactional Outbox vs. Microservices + Kafka/RabbitMQ
- **Decision:** Use a modular Python FastAPI backend with a **PostgreSQL Transactional Outbox** (`public.lifecycle_events` + `public.event_deliveries`) processed by an async worker using `SELECT ... FOR UPDATE SKIP LOCKED`.
- **Alternative Considered:** Separate microservices communicating over an external message broker (Apache Kafka or RabbitMQ).
- **Justification:**
  1. **True Atomicity Without Dual-Write Bugs:** Committing the `employees` row and `lifecycle_events` row in a single PostgreSQL ACID transaction guarantees an event is never lost if a broker is unreachable.
  2. **Lower Cost & Operational Simplicity:** Eliminates extra cloud broker hosting costs (directly supporting our Solution Report Fixed/Variable Cost Model) and avoids broker crashes during live Sprint Review demonstrations.
  3. **Concurrency Ready:** PostgreSQL `FOR UPDATE SKIP LOCKED` + partial queue indexes provide non-blocking parallel worker dispatch.

## ADR-02: Hybrid Connector Adapter Pattern (Real GitHub & Real Jira + Mock Workspace & Mock Payroll)
- **Decision:** Implement a common `BaseConnector` interface shared across **2 Real SaaS Connectors** (`GitHubOrgConnector`, `JiraCloudConnector`) and **2 Sandbox Mock Connectors** (`MockWorkspaceConnector`, `MockPayrollConnector`).
- **Justification:**
  1. Proves real-world REST API authentication, rate-limit handling, invitation states, and webhook signatures on GitHub Education Org and Jira Cloud Free (managing Jira Users & Groups rather than Enterprise-only project roles).
  2. Enables deterministic fault injection (`HTTP_503` / `TIMEOUT`), duplicate-delivery testing, and enterprise workspace/payroll simulations without paid Google Workspace or Slack Enterprise licenses.

## ADR-03: Defense-in-Depth Security (Supabase Auth + FastAPI RBAC + Postgres RLS + Append-Only Audit Trigger)
- **Decision:** Combine Supabase Auth (handling login, one-time password recovery links, and password updates) with strict FastAPI server-side role checks (`public.user_profiles.role`), PostgreSQL Row-Level Security on all 9 tables, and a `BEFORE UPDATE OR DELETE` trigger blocking any mutation of `public.audit_logs`.
- **Justification:** Directly addresses OWASP Top 10:2025 Broken Access Control (`A01`), Identification/Authentication (`A07`), and Logging/Integrity (`A09`).
