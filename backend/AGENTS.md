# Backend AGENTS.md (`backend/`)

## Stack & Commands
- **Runtime:** Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 (or `psycopg` v3 pool), `httpx`, `pytest`.
- **Setup:**
  - `python -m venv .venv`
  - `.venv\Scripts\activate` (Windows) or `source .venv/bin/activate` (Linux/Codex Cloud)
  - `pip install -r requirements.txt`
- **Run Dev Server:** `uvicorn app.main:app --reload --port 8000`
- **Run Tests:** `pytest -q`

## Recommended Directory Layout
- `app/main.py` — FastAPI app, CORS, lifespan startup/shutdown for the async Outbox Worker.
- `app/config.py` — `pydantic-settings` loading from `backend/.env`.
- `app/db.py` — Database engine/session (`DATABASE_URL` pointing to Supabase Postgres; support SQLite/test DB override in `pytest`).
- `app/auth.py` — Verify Supabase JWT (via Supabase `/auth/v1/user` or JWKS `ES256`/`HS256`), fetch `public.user_profiles`, and provide `require_roles(*roles)` FastAPI dependencies.
- `app/schemas/` — Pydantic v2 request/response models and the versioned Event Envelope (`schema_version = "1.0"`).
- `app/routers/` — `auth.py`, `employees.py`, `connectors.py`, `deliveries.py`, `audit.py`, `payroll.py`, `portal.py`, `webhooks.py`.
- `app/worker/outbox.py` — Background worker claiming `PENDING` / `RETRY_SCHEDULED` rows from `public.event_deliveries` using `FOR UPDATE SKIP LOCKED`.
- `app/connectors/` — `base.py` (`BaseConnector`), `mock_workspace.py`, `github_org.py`, `jira_cloud.py`, `mock_payroll.py`.

## Connector Rules
1. **Real GitHub (`github_org.py`):** Operate ONLY against `settings.GITHUB_TEST_ORG`. Use GitHub REST API (`PUT /orgs/{org}/teams/{team_slug}/memberships/{username}` or email invitation on hire; `DELETE /orgs/{org}/members/{username}` / cancel invitation on exit). Track invitation state (`PENDING_INVITE` vs `ACTIVE`) in `public.access_grants`. If `GITHUB_ORG_TOKEN` is unset in local tests, fail gracefully with a clear sanitized config message rather than crashing the worker.
2. **Real Jira Cloud (`jira_cloud.py` — Sprint 2):** Jira Cloud Free does not support per-project custom role assignment via API; manage **Jira Users & User Groups** (`POST /rest/api/3/user`, `POST /rest/api/3/group/user`, `DELETE /rest/api/3/group/user`).
3. **Mock Workspace & Mock Payroll:** Persist state cleanly in `public.access_grants` and `public.mock_payroll_profiles` respectively, honoring `connectors.simulate_fault_mode` (`HTTP_503` / `TIMEOUT`) when set.
