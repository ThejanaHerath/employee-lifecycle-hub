import asyncio
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from uuid import uuid4

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.rows import dict_row
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import create_async_engine

from app.config import Settings
from app.main import create_app

PASSWORD = "Local-hr-test-passphrase"
MIGRATIONS_DIR = Path(__file__).resolve().parents[2] / "supabase/migrations"
TABLES = ("employees", "lifecycle_events", "event_deliveries", "audit_logs")
HIRE = {
    "employee_code": "EMP-1001",
    "full_name": "Amaya Bandara",
    "work_email": "amaya@surge-demo.test",
    "github_username": "amaya-test-dev",
    "job_role": "Software Engineer",
    "department_team": "Engineering",
    "start_date": "2026-12-08",
}


@pytest.fixture(scope="module")
def postgres_admin():
    value = os.environ.get("HR_TEST_DATABASE_URL")
    if not value:
        pytest.skip("Set HR_TEST_DATABASE_URL to a disposable local PostgreSQL server")
    url = make_url(value)
    if url.host not in {"localhost", "127.0.0.1", "::1"} or "hostaddr" in url.query:
        pytest.fail("HR integration tests require a loopback PostgreSQL connection")
    driver_url = url.set(drivername="postgresql").render_as_string(hide_password=False)
    with psycopg.connect(driver_url, autocommit=True) as admin:
        # Supabase roles required to apply the production migration on vanilla PostgreSQL.
        for role in ("anon", "authenticated", "service_role"):
            present = admin.execute("select 1 from pg_roles where rolname = %s", (role,)).fetchone()
            if present is None:
                admin.execute(sql.SQL("create role {}").format(sql.Identifier(role)))
        yield url, admin


@pytest.fixture
def hr_hub(postgres_admin):
    url, admin = postgres_admin
    name = f"elhub_tc_{uuid4().hex}"
    admin.execute(sql.SQL("create database {}").format(sql.Identifier(name)))
    try:
        database_url = url.set(database=name, drivername="postgresql")
        direct_url = database_url.render_as_string(hide_password=False)
        with psycopg.connect(direct_url) as database:
            database.execute("""
                create schema auth;
                create table auth.users (id uuid primary key);
                create function auth.uid() returns uuid language sql stable as 'select null::uuid';
            """)
            for migration in sorted(MIGRATIONS_DIR.glob("*.sql")):
                database.execute(migration.read_text(encoding="utf-8-sig"))

        engine = create_async_engine(
            database_url.set(drivername="postgresql+psycopg").render_as_string(hide_password=False),
            hide_parameters=True,
        )
        app = create_app(Settings(_env_file=None, auth_mode="test", dev_test_password=PASSWORD))
        with TestClient(
            app, base_url="http://localhost:8000", client=("127.0.0.1", 42000),
            backend_options={"loop_factory": asyncio.SelectorEventLoop},
        ) as client:
            app.state.database = engine
            try:
                with psycopg.connect(direct_url, autocommit=True, row_factory=dict_row) as database:
                    for account in app.state.auth_provider.accounts.values():
                        database.execute("insert into auth.users (id) values (%s)", (account.profile.user_id,))
                    yield client, database
            finally:
                client.portal.call(engine.dispose)
    finally:
        admin.execute(sql.SQL("drop database {} with (force)").format(sql.Identifier(name)))


@pytest.fixture
def hr_headers(hr_hub):
    return bearer(hr_hub[0], "hr@surge-demo.test")


def bearer(client, email):
    response = client.post("/api/auth/sign-in", json={"email": email, "password": PASSWORD})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def hire(client, headers, **overrides):
    return client.post("/api/employees", json={**HIRE, **overrides}, headers=headers)


def record_exit(client, headers, employee_id, exit_date="2026-12-20"):
    return client.post(
        f"/api/employees/{employee_id}/exit", json={"exit_date": exit_date}, headers=headers
    )


def seed_manager(
    database,
    *,
    employee_code="MGR-001",
    full_name="Roshan Jayawardena",
    work_email="manager@surge-demo.test",
    job_role="Engineering Manager",
    department_team="Engineering",
    employment_status="ACTIVE",
):
    row = database.execute(
        """
        insert into public.employees
            (employee_code, full_name, work_email, job_role, department_team,
             employment_status, start_date, sequence_version, is_manager)
        values (%s, %s, %s, %s, %s, %s, '2025-01-15', 1, true)
        returning id, employee_code, full_name, work_email, job_role, department_team,
                  employment_status, is_manager
        """,
        (employee_code, full_name, work_email, job_role, department_team, employment_status),
    ).fetchone()
    return {**row, "id": str(row["id"])}


def counts(database):
    return tuple(
        database.execute(sql.SQL("select count(*) as total from public.{}").format(sql.Identifier(table)))
        .fetchone()["total"] for table in TABLES
    )


def test_tc_hr_01_hire_commits_employee_event_deliveries_and_audit(hr_hub, hr_headers):
    client, database = hr_hub
    # Jira still subscribes to the event but is paused. Payroll is enabled for exit only.
    database.execute("update public.connectors set status = 'PAUSED' where id = 'jira_cloud'")
    database.execute("""
        update public.connectors set status = 'ENABLED', subscribed_events = array['employee.exited']
        where id = 'mock_payroll'
    """)
    response = hire(client, hr_headers)
    assert response.status_code == 201
    employee = response.json()
    assert response.headers["Location"] == f"/api/employees/{employee['id']}"
    assert response.headers["Cache-Control"] == "no-store"
    assert employee["employment_status"] == "ACTIVE" and employee["sequence_version"] == 1
    assert counts(database) == (1, 1, 2, 1)
    event = database.execute("select * from public.lifecycle_events").fetchone()
    assert event["event_type"] == "employee.hired"
    assert event["schema_version"] == "1.0" and event["sequence_version"] == 1
    assert event["idempotency_key"] == f"emp:{employee['id']}:seq:1:employee.hired"
    assert event["occurred_at"].utcoffset().total_seconds() == 0
    assert event["payload"] == {
        "employee_code": HIRE["employee_code"],
        "work_email": HIRE["work_email"],
        "github_username": HIRE["github_username"],
        "job_role": HIRE["job_role"],
        "department_team": HIRE["department_team"],
        "previous": None,
        "current": {
            "employment_status": "ACTIVE", "job_role": HIRE["job_role"],
            "department_team": HIRE["department_team"],
        },
    }
    deliveries = database.execute("select * from public.event_deliveries").fetchall()
    assert {delivery["connector_id"] for delivery in deliveries} == {"github_org", "mock_workspace"}
    assert all(delivery["event_id"] == event["id"] for delivery in deliveries)
    assert all(delivery["operation_action"] == "PROVISION" and delivery["delivery_status"] == "PENDING"
               for delivery in deliveries)
    audit = database.execute("select * from public.audit_logs").fetchone()
    assert audit["event_id"] == event["id"] and str(audit["actor_user_id"]) == employee["created_by"]
    assert audit["action"] == "employee.hired" and audit["outcome"] == "SUCCEEDED"


def test_tc_hr_02_duplicate_email_conflicts_without_writing(hr_hub, hr_headers):
    client, database = hr_hub
    assert hire(client, hr_headers).status_code == 201
    assert hire(client, hr_headers, employee_code="EMP-2001", work_email=HIRE["work_email"].upper()).status_code == 409
    assert counts(database) == (1, 1, 2, 1)


def test_tc_hr_02_concurrent_duplicate_email_only_commits_one_hire(hr_hub, hr_headers):
    client, database = hr_hub
    with ThreadPoolExecutor(max_workers=2) as pool:
        requests = [pool.submit(hire, client, hr_headers, employee_code=code) for code in ("EMP-3001", "EMP-3002")]
        assert sorted(request.result().status_code for request in requests) == [201, 409]
    assert counts(database) == (1, 1, 2, 1)


def test_tc_hr_03_invalid_hire_fields_write_nothing(hr_hub, hr_headers):
    client, database = hr_hub
    missing = {key: value for key, value in HIRE.items() if key != "job_role"}
    assert client.post("/api/employees", json=missing, headers=hr_headers).status_code == 422
    assert hire(client, hr_headers, work_email="invalid").status_code == 422
    assert hire(client, hr_headers, github_username="invalid/username").status_code == 422
    assert hire(client, hr_headers, manager_id=str(uuid4())).status_code == 422
    assert counts(database) == (0, 0, 0, 0)


@pytest.mark.parametrize("failure_table", ["lifecycle_events", "event_deliveries", "audit_logs"])
def test_tc_hr_04_database_errors_rollback_every_write(hr_hub, hr_headers, failure_table):
    client, database = hr_hub
    database.execute(sql.SQL("alter table public.{} add constraint simulate_write_failure check (false)")
                     .format(sql.Identifier(failure_table)))
    response = hire(client, hr_headers)
    assert response.status_code == 500
    assert "simulate_write_failure" not in response.text
    assert counts(database) == (0, 0, 0, 0)


def test_tc_hr_05_non_hr_cannot_hire(hr_hub):
    client, database = hr_hub
    assert hire(client, bearer(client, "it@surge-demo.test")).status_code == 403
    assert hire(client, {}).status_code == 401
    assert counts(database) == (0, 0, 0, 0)


def test_tc_hr_06_directory_searches_name_and_email_with_stable_pages(hr_hub, hr_headers):
    client, _ = hr_hub
    assert hire(client, hr_headers).status_code == 201
    assert hire(client, hr_headers, employee_code="EMP-1002", full_name="Dilani Fernando",
                work_email="audits_2026@surge-demo.test", github_username=None).status_code == 201
    for query, name in (("BANDARA", "Amaya Bandara"), ("AUDITS_2026@", "Dilani Fernando")):
        response = client.get("/api/employees", headers=hr_headers, params={"q": query})
        assert response.status_code == 200
        assert [row["full_name"] for row in response.json()["items"]] == [name]
    no_matches = client.get("/api/employees", headers=hr_headers, params={"q": "%"})
    assert no_matches.json()["items"] == []
    first = client.get("/api/employees", headers=hr_headers, params={"limit": 1}).json()
    second = client.get("/api/employees", headers=hr_headers, params={"after": first["next_cursor"], "limit": 1}).json()
    assert [first["items"][0]["full_name"], second["items"][0]["full_name"]] == ["Amaya Bandara", "Dilani Fernando"]
    assert second["next_cursor"] is None


def test_tc_hr_07_non_hr_cannot_list_read_or_exit_employees(hr_hub, hr_headers):
    client, database = hr_hub
    employee_id = hire(client, hr_headers).json()["id"]
    non_hr = bearer(client, "manager@surge-demo.test")
    assert client.get("/api/employees", headers=non_hr).status_code == 403
    assert client.get(f"/api/employees/{employee_id}", headers=non_hr).status_code == 403
    assert record_exit(client, non_hr, employee_id).status_code == 403
    assert counts(database) == (1, 1, 2, 1)


def test_tc_hr_08_detail_shows_authoritative_fields_version_and_manager(hr_hub, hr_headers):
    client, database = hr_hub
    manager = seed_manager(database)
    employee = hire(client, hr_headers, manager_id=manager["id"]).json()
    response = client.get(f"/api/employees/{employee['id']}", headers=hr_headers)
    assert response.status_code == 200
    detail = response.json()
    assert {key: detail[key] for key in HIRE} == HIRE
    assert detail["is_manager"] is False
    assert detail["manager_id"] == manager["id"] and detail["manager_name"] == manager["full_name"]
    assert detail["employment_status"] == "ACTIVE" and detail["sequence_version"] == 1
    assert detail["id"] == employee["id"] and detail["exit_date"] is None
    assert client.get(f"/api/employees/{uuid4()}", headers=hr_headers).status_code == 404


def test_bug_004_only_active_managers_are_listed_and_accepted_as_manager(hr_hub, hr_headers):
    client, database = hr_hub
    active_manager = seed_manager(database)
    exited_manager = seed_manager(
        database,
        employee_code="MGR-002",
        full_name="Former Manager",
        work_email="former.manager@surge-demo.test",
        employment_status="EXITED",
    )
    regular = hire(client, hr_headers).json()
    assert regular["is_manager"] is False

    # Directory lists all staff (including active managers with is_manager=True)
    directory = client.get("/api/employees", headers=hr_headers).json()["items"]
    assert {row["employee_code"]: row["is_manager"] for row in directory} == {
        "EMP-1001": False,
        "MGR-001": True,
        "MGR-002": True,
    }

    # Manager picker query returns ONLY active designated managers (never regular hires or exited managers)
    managers_only = client.get("/api/employees", headers=hr_headers, params={"managers_only": "true"})
    assert managers_only.status_code == 200
    assert [row["employee_code"] for row in managers_only.json()["items"]] == ["MGR-001"]

    # Backend rejects both regular employees and exited managers as manager_id
    non_manager_resp = hire(
        client, hr_headers, employee_code="EMP-1002",
        work_email="second@surge-demo.test", manager_id=regular["id"],
    )
    assert non_manager_resp.status_code == 422
    exited_manager_resp = hire(
        client, hr_headers, employee_code="EMP-1003",
        work_email="third@surge-demo.test", manager_id=exited_manager["id"],
    )
    assert exited_manager_resp.status_code == 422
    assert counts(database) == (3, 1, 2, 1)

    # Active seeded manager succeeds
    valid_resp = hire(
        client, hr_headers, employee_code="EMP-1004",
        work_email="fourth@surge-demo.test", manager_id=active_manager["id"],
    )
    assert valid_resp.status_code == 201
    assert valid_resp.json()["manager_id"] == active_manager["id"]
    assert valid_resp.json()["is_manager"] is False


def test_tc_hr_09_exit_commits_new_version_event_deliveries_and_audit(hr_hub, hr_headers):
    client, database = hr_hub
    employee_id = hire(client, hr_headers).json()["id"]
    assert record_exit(client, hr_headers, employee_id, "2026-12-01").status_code == 422
    response = record_exit(client, hr_headers, employee_id)
    assert response.status_code == 200
    assert response.json()["employment_status"] == "EXITED"
    assert response.json()["exit_date"] == "2026-12-20" and response.json()["sequence_version"] == 2
    assert counts(database) == (1, 2, 4, 2)
    event = database.execute("select * from public.lifecycle_events where event_type = 'employee.exited'").fetchone()
    assert event["schema_version"] == "1.0" and event["sequence_version"] == 2
    assert event["payload"]["previous"]["employment_status"] == "ACTIVE"
    assert event["payload"]["current"]["employment_status"] == "EXITED"
    assert event["payload"]["current"]["exit_date"] == "2026-12-20"
    deliveries = database.execute("select * from public.event_deliveries where event_id = %s", (event["id"],)).fetchall()
    assert {row["connector_id"] for row in deliveries} == {"github_org", "mock_workspace"}
    assert all(row["operation_action"] == "REVOKE" and row["delivery_status"] == "PENDING" for row in deliveries)
    audit = database.execute("select * from public.audit_logs where event_id = %s", (event["id"],)).fetchone()
    assert audit["action"] == "employee.exited"


def test_tc_hr_09_exit_late_failure_leaves_prior_employee_state(hr_hub, hr_headers):
    client, database = hr_hub
    employee_id = hire(client, hr_headers).json()["id"]
    database.execute("alter table public.audit_logs add constraint fail_exit check (action <> 'employee.exited')")
    assert record_exit(client, hr_headers, employee_id).status_code == 500
    current = client.get(f"/api/employees/{employee_id}", headers=hr_headers).json()
    assert current["employment_status"] == "ACTIVE" and current["sequence_version"] == 1
    assert current["exit_date"] is None and counts(database) == (1, 1, 2, 1)


def test_tc_hr_10_overlapping_exits_commit_once(hr_hub, hr_headers):
    client, database = hr_hub
    employee_id = hire(client, hr_headers).json()["id"]
    with ThreadPoolExecutor(max_workers=2) as pool:
        requests = [pool.submit(record_exit, client, hr_headers, employee_id) for _ in range(2)]
        assert sorted(request.result().status_code for request in requests) == [200, 409]
    assert record_exit(client, hr_headers, employee_id).status_code == 409
    assert counts(database) == (1, 2, 4, 2)
