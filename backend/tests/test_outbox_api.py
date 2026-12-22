import asyncio
import json
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import httpx
import pytest

from app.connectors.base import ConnectorFailure, DeliveryContext, Grant
from app.connectors.github_org import GitHubOrgConnector
from app.worker.outbox import OutboxWorker

from test_employees_api import bearer, hire, hr_headers, hr_hub, postgres_admin, record_exit


class GitHub:
    def __init__(self, *, initial="pending", timeout_after_write=False):
        self.initial = initial
        self.timeout_after_write = timeout_after_write
        self.state = None
        self.put_count = 0
        self.revoke_count = 0

    def __call__(self, request):
        assert request.url.scheme == "https" and request.url.host == "api.github.com"
        assert request.headers["Authorization"] == "Bearer test-github-credential"
        assert request.url.path.startswith("/orgs/lifecycle-test/")
        route = request.url.path.removeprefix("/orgs/lifecycle-test/")
        if route == "teams/engineering/memberships/amaya-test-dev":
            if request.method == "GET":
                return httpx.Response(200, json={"state": self.state}) if self.state else httpx.Response(404)
            assert request.method == "PUT" and json.loads(request.content) == {"role": "member"}
            self.put_count += 1
            self.state = self.initial
            if self.timeout_after_write:
                raise httpx.ReadTimeout("private raw response test-github-credential", request=request)
            return httpx.Response(200, json={"state": self.state})
        if route == "members/amaya-test-dev" and request.method == "DELETE":
            self.state = None
            self.revoke_count += 1
            return httpx.Response(204)
        if route == "invitations" and request.method == "GET":
            return httpx.Response(200, json=[])
        pytest.fail(f"Unexpected GitHub route {route}")


def run_worker(client, github=None, *, count=10, parallel=False, refresh=False):
    async def exercise():
        transport = httpx.MockTransport(github or (lambda _: pytest.fail("Unexpected external call")))
        async with httpx.AsyncClient(transport=transport) as http:
            connector = GitHubOrgConnector(http, "lifecycle-test" if github else "", "test-github-credential" if github else "")
            worker = OutboxWorker(client.app.state.database, connector)
            if parallel:
                await asyncio.gather(*(worker.process_next() for _ in range(count)))
            else:
                for _ in range(count):
                    if not await worker.process_next():
                        break
            if refresh:
                await worker.refresh_pending()

    client.portal.call(exercise)


def people_setup(client, headers, employee_id):
    response = client.get(f"/api/employees/{employee_id}/setup-progress", headers=headers)
    assert response.status_code == 200
    return response.json()["phase"], {entry["connector_id"]: entry["status"] for entry in response.json()["platforms"]}


def outbox_rows(database):
    return database.execute("""
        select d.*, ev.event_type from public.event_deliveries d
        join public.lifecycle_events ev on ev.id = d.event_id
        order by ev.sequence_version, d.connector_id
    """).fetchall()


def test_tc_cfg_01_connector_registry_and_it_rbac(hr_hub, hr_headers):
    client, _ = hr_hub
    it = bearer(client, "it@surge-demo.test")
    response = client.get("/api/connectors", headers=it)
    assert response.status_code == 200
    rows = {row["id"]: row for row in response.json()}
    assert {name: (row["connector_kind"], row["status"]) for name, row in rows.items()} == {
        "github_org": ("REAL", "ENABLED"), "mock_workspace": ("MOCK", "ENABLED"),
        "jira_cloud": ("REAL", "DISABLED"), "mock_payroll": ("MOCK", "DISABLED"),
    }
    assert "employee.hired" in rows["github_org"]["subscribed_events"]
    assert client.get("/api/connectors", headers=hr_headers).status_code == 403
    assert client.get("/api/connectors").status_code == 401


def test_tc_con_01_02_mock_account_is_granted_and_deactivated(hr_hub, hr_headers):
    client, database = hr_hub
    it = bearer(client, "it@surge-demo.test")
    employee = hire(client, hr_headers).json()
    run_worker(client)
    grant = database.execute("select * from public.access_grants").fetchone()
    assert grant["grant_status"] == "ACTIVE" and grant["observed_state"] == "ACTIVE"
    assert grant["grant_name"] == "workspace:engineering" and grant["external_account_ref"] == employee["id"]
    assert grant["source_event_id"] == outbox_rows(database)[1]["event_id"]
    assert client.get("/api/connectors/mock-workspace/accounts", headers=it).json()[0]["account_status"] == "ACTIVE"
    assert client.get("/api/connectors/mock-workspace/accounts", headers=hr_headers).status_code == 403
    assert record_exit(client, hr_headers, employee["id"]).status_code == 200
    run_worker(client)
    grant = database.execute("select * from public.access_grants").fetchone()
    assert grant["grant_status"] == "REVOKED" and grant["revoked_at"] is not None
    assert grant["source_event_id"] == outbox_rows(database)[3]["event_id"]
    accounts = client.get("/api/connectors/mock-workspace/accounts", headers=it).json()
    assert len(accounts) == 1 and accounts[0]["account_status"] == "DEACTIVATED"
    assert accounts[0]["grants"] == [{"grant_name": "workspace:engineering", "grant_status": "REVOKED"}]


def test_tc_gh_01_03_pending_invite_becomes_active_then_revokes(hr_hub, hr_headers):
    client, database = hr_hub
    github = GitHub()
    employee = hire(client, hr_headers).json()
    run_worker(client, github)
    assert github.put_count == 1
    get_grant = "select * from public.access_grants where connector_id = 'github_org'"
    grant = database.execute(get_grant).fetchone()
    assert grant["grant_status"] == "PENDING_INVITE" and grant["grant_name"] == "engineering"
    assert people_setup(client, hr_headers, employee["id"])[1]["github_org"] == "PENDING"
    github.state = "active"
    database.execute("update public.access_grants set updated_at = now() - interval '1 minute' where connector_id = 'github_org'")
    run_worker(client, github, refresh=True)
    assert database.execute(get_grant).fetchone()["grant_status"] == "ACTIVE"
    assert people_setup(client, hr_headers, employee["id"])[1]["github_org"] == "COMPLETE"
    assert record_exit(client, hr_headers, employee["id"]).status_code == 200
    run_worker(client, github)
    assert github.revoke_count == 1
    assert database.execute(get_grant).fetchone()["grant_status"] == "REVOKED"


def test_tc_gh_02_missing_handle_synthetic_email_and_missing_config_are_clean(hr_hub, hr_headers):
    client, database = hr_hub
    assert hire(client, hr_headers, github_username=None).status_code == 201
    github = GitHub()
    run_worker(client, github)
    failures = outbox_rows(database)
    assert failures[0]["delivery_status"] == "FAILED"
    assert "deliverable test email" in failures[0]["sanitized_error"]
    assert github.put_count == 0
    assert hire(client, hr_headers, employee_code="EMP-2000", work_email="second@surge-demo.test").status_code == 201
    run_worker(client)
    failures = outbox_rows(database)
    assert any("credentials are missing" in (row["sanitized_error"] or "") for row in failures)


def test_tc_gh_email_invite_and_cancellation_are_org_scoped():
    seen = []

    def github(request):
        path = request.url.path
        seen.append((request.method, path))
        assert request.url.host == "api.github.com" and path.startswith("/orgs/lifecycle-test/")
        if path.endswith("/teams/engineering"):
            return httpx.Response(200, json={"id": 21})
        if path.endswith("/invitations") and request.method == "POST":
            assert json.loads(request.content) == {
                "email": "engineer@demo-company.net", "role": "direct_member", "team_ids": [21],
            }
            return httpx.Response(201, json={"id": 43})
        if path.endswith("/invitations"):
            invitations = [{"id": 43, "email": "engineer@demo-company.net"}] if len(seen) > 2 else []
            return httpx.Response(200, json=invitations)
        assert path.endswith("/invitations/43") and request.method == "DELETE"
        return httpx.Response(204)

    async def exercise():
        async with httpx.AsyncClient(transport=httpx.MockTransport(github)) as http:
            connector = GitHubOrgConnector(http, "lifecycle-test", "test")
            identity = uuid4()
            provision = DeliveryContext(identity, "engineer@demo-company.net", None, ("engineering",), (), False, None)
            grants = tuple([grant async for grant in connector.provision(provision)])
            assert grants == (Grant("engineering", "invite:43", "PENDING_INVITE", 201),)
            revoke = DeliveryContext(identity, provision.work_email, None, provision.targets, grants, True, None)
            assert await connector.revoke(revoke) == 204
            dangerous = GitHubOrgConnector(http, "../outside", "test")
            with pytest.raises(ConnectorFailure, match="organization or credentials"):
                await dangerous.observe("engineering", "amaya-test-dev")

    asyncio.run(exercise())


def test_tc_idem_01_02_skip_locked_parallel_workers_and_duplicate_api(hr_hub, hr_headers):
    client, database = hr_hub
    it = bearer(client, "it@surge-demo.test")
    assert hire(client, hr_headers).status_code == 201
    rows = outbox_rows(database)
    github = GitHub(initial="active")
    with database.transaction():
        database.execute("select id from public.event_deliveries where id = %s for update", (rows[0]["id"],))
        run_worker(client, github, count=2, parallel=True)
        assert github.put_count == 0
    run_worker(client, github, count=5, parallel=True)
    endpoint = f"/api/events/{rows[0]['event_id']}/simulate-duplicate"
    assert client.post(endpoint, headers=hr_headers).status_code == 403
    with ThreadPoolExecutor(max_workers=3) as pool:
        responses = [pool.submit(client.post, endpoint, headers=it) for _ in range(3)]
        assert all(request.result().json() == {"outcome": "DUPLICATE_IGNORED", "duplicates_ignored": 2} for request in responses)
    run_worker(client, github)
    assert github.put_count == 1
    assert len(outbox_rows(database)) == 2
    grants = database.execute("""
        select connector_id, count(*) as total, count(distinct external_account_ref) as accounts
        from public.access_grants group by connector_id
    """).fetchall()
    assert {row["connector_id"]: (row["total"], row["accounts"]) for row in grants} == {
        "github_org": (1, 1), "mock_workspace": (1, 1),
    }


def test_tc_idem_02_uncertain_external_write_reconciles_before_retry(hr_hub, hr_headers):
    client, database = hr_hub
    assert hire(client, hr_headers).status_code == 201
    github = GitHub(initial="active", timeout_after_write=True)
    run_worker(client, github)
    failure = outbox_rows(database)[0]
    assert failure["delivery_status"] == "RETRY_SCHEDULED" and "timed out" in failure["sanitized_error"]
    database.execute("update public.event_deliveries set next_attempt_at = now() where id = %s", (failure["id"],))
    run_worker(client, github)
    refreshed = outbox_rows(database)[0]
    assert refreshed["delivery_status"] == "SUCCEEDED" and refreshed["attempt_count"] == 2
    assert github.put_count == 1
    # Once the uncertain write is reconciled, neither connector may be applied again.
    run_worker(client, github, count=5, parallel=True)
    assert github.put_count == 1
    assert {row["connector_id"]: (row["delivery_status"], row["attempt_count"])
            for row in outbox_rows(database)} == {
        "github_org": ("SUCCEEDED", 2), "mock_workspace": ("SUCCEEDED", 1),
    }
    grants = database.execute("""
        select connector_id, count(*) as total, count(distinct external_account_ref) as accounts
        from public.access_grants group by connector_id
    """).fetchall()
    assert {row["connector_id"]: (row["total"], row["accounts"]) for row in grants} == {
        "github_org": (1, 1), "mock_workspace": (1, 1),
    }


def test_delayed_and_replayed_hires_cannot_restore_access(hr_hub, hr_headers):
    client, database = hr_hub
    employee = hire(client, hr_headers).json()
    assert record_exit(client, hr_headers, employee["id"]).status_code == 200
    database.execute("""
        insert into public.event_deliveries (event_id, connector_id, employee_id, operation_action, is_replay)
        select event_id, connector_id, employee_id, operation_action, true
        from public.event_deliveries where operation_action = 'PROVISION'
    """)
    github = GitHub()
    run_worker(client, github, count=10, parallel=True)
    assert github.put_count == 0
    assert all(row["delivery_status"] == "SUPERSEDED" for row in outbox_rows(database) if row["event_type"] == "employee.hired")
    assert not database.execute("select id from public.access_grants").fetchall()


def test_tc_mon_01_02_inspector_separates_access_and_sanitizes_old_errors(hr_hub, hr_headers):
    client, database = hr_hub
    it = bearer(client, "it@surge-demo.test")
    assert hire(client, hr_headers).status_code == 201
    github = GitHub()
    run_worker(client, github)
    endpoint = "/api/deliveries"
    assert client.get(endpoint, headers=hr_headers).status_code == 403
    response = client.get(endpoint, headers=it)
    delivery = next(item for item in response.json()["items"] if item["connector_id"] == "github_org")
    assert delivery["delivery_status"] == "SUCCEEDED" and delivery["http_status"] == 200
    assert delivery["observed_access"][0]["observed_state"] == "PENDING_INVITE"
    assert delivery["event"]["event_type"] == "employee.hired" and delivery["event"]["schema_version"] == "1.0"
    assert delivery["event"]["payload"]["github_username"] == "amaya-test-dev"
    database.execute("""
        update public.event_deliveries set delivery_status = 'FAILED',
        sanitized_error = 'Do not expose this raw secret' where id = %s
    """, (delivery["id"],))
    response = client.get(endpoint, params={"event_id": delivery["event_id"]}, headers=it)
    assert "raw secret" not in response.text
    failure = next(item for item in response.json()["items"] if item["connector_id"] == "github_org")
    assert failure["sanitized_error"] == "The connector could not complete the operation."


def test_tc_mon_03_hr_badges_move_from_queued_to_terminal_statuses(hr_hub, hr_headers):
    client, _ = hr_hub
    employee = hire(client, hr_headers).json()
    assert people_setup(client, hr_headers, employee["id"]) == (
        "ONBOARDING", {"github_org": "PENDING", "mock_workspace": "PENDING"},
    )
    run_worker(client)
    assert people_setup(client, hr_headers, employee["id"]) == (
        "ONBOARDING", {"github_org": "FAILED", "mock_workspace": "COMPLETE"},
    )
    assert record_exit(client, hr_headers, employee["id"]).status_code == 200
    assert people_setup(client, hr_headers, employee["id"])[0] == "OFFBOARDING"
    assert people_setup(client, hr_headers, employee["id"])[1]["mock_workspace"] == "PENDING"
    run_worker(client)
    assert people_setup(client, hr_headers, employee["id"])[1]["mock_workspace"] == "COMPLETE"
    it = bearer(client, "it@surge-demo.test")
    assert client.get(f"/api/employees/{employee['id']}/setup-progress", headers=it).status_code == 403
