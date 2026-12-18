import asyncio
import logging
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncConnection, AsyncEngine

from ..connectors.base import MESSAGES, BaseConnector, ConnectorFailure, DeliveryContext, Grant
from ..connectors.github_org import GitHubOrgConnector, valid_handle
from ..connectors.mock_workspace import MockWorkspaceConnector

logger = logging.getLogger(__name__)

CLAIM = text("""
    with candidate as (
        select d.id
        from public.event_deliveries d
        join public.connectors c on c.id = d.connector_id
        where c.status = 'ENABLED' and d.next_attempt_at <= now()
          and d.delivery_status in ('PENDING', 'RETRY_SCHEDULED', 'PROCESSING', 'PAUSED')
        order by d.next_attempt_at, d.created_at, d.id
        limit 1 for update of d skip locked
    )
    update public.event_deliveries d
    set delivery_status = 'PROCESSING', attempt_count = d.attempt_count + 1,
        last_attempted_at = now(), next_attempt_at = now() + interval '60 seconds',
        response_summary = case when d.delivery_status = 'PROCESSING'
            then d.response_summary || '{"uncertain_external_write": true}'::jsonb
            else d.response_summary end
    from candidate where candidate.id = d.id
    returning d.id, d.attempt_count
""")

DELIVERY = text("""
    select d.*, ev.event_type, ev.sequence_version, ev.schema_version,
           c.status as connector_status, c.simulate_fault_mode
    from public.event_deliveries d
    join public.lifecycle_events ev on ev.id = d.event_id and ev.employee_id = d.employee_id
    join public.connectors c on c.id = d.connector_id
    where d.id = :id and d.attempt_count = :attempt and d.delivery_status = 'PROCESSING'
    for update of d
""")

EMPLOYEE = text("""
    select id, work_email, github_username, job_role, department_team,
           employment_status, sequence_version
    from public.employees where id = :id for update
""")


async def get_context(connection, delivery, employee):
    params = {"employee_id": employee["id"], "connector_id": delivery["connector_id"]}
    result = await connection.execute(text("""
        select distinct target_grant from public.access_mapping_rules
        where connector_id = :connector_id and is_active
          and ((subject_type = 'ROLE' and subject_value = :role)
            or (subject_type = 'TEAM' and subject_value = :team))
        order by target_grant
    """), {**params, "role": employee["job_role"], "team": employee["department_team"]})
    targets = tuple(result.scalars())
    rows = await connection.execute(text("""
        select grant_name, external_account_ref, grant_status
        from public.access_grants
        where employee_id = :employee_id and connector_id = :connector_id
          and grant_status <> 'REVOKED'
        order by grant_name
    """), params)
    grants = tuple(Grant(name, account_ref or "", status) for name, account_ref, status in rows)
    attempted = False
    if delivery["event_type"] == "employee.exited" and not grants:
        attempted = await connection.scalar(text("""
            select exists (
                select 1 from public.event_deliveries d
                join public.lifecycle_events ev on ev.id = d.event_id
                where d.employee_id = :employee_id and d.connector_id = :connector_id
                  and ev.event_type = 'employee.hired' and d.attempt_count > 0
                  and (
                    d.delivery_status = 'PROCESSING'
                    or d.response_summary ->> 'uncertain_external_write' = 'true'
                    or d.sanitized_error in (:timeout, :unavailable, :response, :internal)
                  )
            )
        """), {**params, "timeout": MESSAGES["TIMEOUT"], "unavailable": MESSAGES["GITHUB_UNAVAILABLE"],
               "response": MESSAGES["GITHUB_RESPONSE"], "internal": MESSAGES["INTERNAL"]})
    return DeliveryContext(
        employee["id"], employee["work_email"], employee["github_username"], targets, grants,
        attempted, delivery["simulate_fault_mode"],
    )


async def save_grant(connection, delivery, grant: Grant):
    await connection.execute(text("""
        insert into public.access_grants
            (employee_id, connector_id, external_account_ref, grant_name, grant_status, observed_state, source_event_id)
        values (:employee_id, :connector_id, :account, :grant_name, :status, :status, :event_id)
        on conflict (employee_id, connector_id, grant_name) do update
        set external_account_ref = excluded.external_account_ref,
            grant_status = excluded.grant_status, observed_state = excluded.observed_state,
            source_event_id = excluded.source_event_id, revoked_at = null,
            updated_at = now()
    """), {
        "employee_id": delivery["employee_id"], "connector_id": delivery["connector_id"],
        "event_id": delivery["event_id"], "account": grant.account_ref, "grant_name": grant.name,
        "status": grant.status,
    })


async def finish(connection, delivery, status, http_status=None, message=None):
    await connection.execute(text("""
        update public.event_deliveries
        set delivery_status = :status, http_status = :http_status, sanitized_error = :message,
            response_summary = case when :uncertain
                then response_summary || '{"uncertain_external_write": true}'::jsonb
                else response_summary end,
            completed_at = case when :status = 'RETRY_SCHEDULED' then null else now() end,
            next_attempt_at = case when :status = 'RETRY_SCHEDULED'
                then now() + make_interval(secs => :delay) else next_attempt_at end
        where id = :id
    """), {
        "id": delivery["id"], "status": status, "http_status": http_status, "message": message,
        "delay": min(120, 15 * delivery["attempt_count"]),
        "uncertain": message in {MESSAGES["TIMEOUT"], MESSAGES["GITHUB_UNAVAILABLE"], MESSAGES["GITHUB_RESPONSE"]},
    })
    if status in {"SUCCEEDED", "FAILED", "SUPERSEDED"}:
        await connection.execute(text("""
            insert into public.audit_logs (actor_label, employee_id, event_id, connector_id, action, outcome)
            values ('Outbox worker', :employee_id, :event_id, :connector_id, :action, :outcome)
        """), {
            "employee_id": delivery["employee_id"], "event_id": delivery["event_id"],
            "connector_id": delivery["connector_id"], "action": "outbox.delivery", "outcome": status,
        })


class OutboxWorker:
    def __init__(self, engine: AsyncEngine, github: GitHubOrgConnector):
        self.engine = engine
        self.github = github
        self.connectors: dict[str, BaseConnector] = {
            "mock_workspace": MockWorkspaceConnector(), "github_org": github,
        }

    async def process_next(self) -> bool:
        async with self.engine.begin() as connection:
            claim = (await connection.execute(CLAIM)).one_or_none()
        if claim is None:
            return False
        async with self.engine.begin() as connection:
            delivery = (await connection.execute(DELIVERY, {
                "id": claim.id, "attempt": claim.attempt_count,
            })).mappings().one_or_none()
            if delivery is not None:
                await self.process(connection, delivery)
        return True

    async def process(self, connection: AsyncConnection, delivery):
        if delivery["connector_status"] != "ENABLED":
            await finish(connection, delivery, "PAUSED")
            return
        # Match HR's record lock. An exit either commits before this check or waits until
        # this bounded connector call finishes, so stale hires cannot restore access.
        employee = (await connection.execute(
            EMPLOYEE, {"id": delivery["employee_id"]}
        )).mappings().one()
        hiring = delivery["event_type"] == "employee.hired"
        exiting = delivery["event_type"] == "employee.exited"
        exited = employee["employment_status"] == "EXITED"
        if (
            delivery["is_replay"] or delivery["sequence_version"] != employee["sequence_version"]
            or (hiring and exited) or (exiting and not exited)
        ):
            await finish(connection, delivery, "SUPERSEDED")
            return
        if delivery["attempt_count"] > delivery["max_attempts"]:
            await finish(connection, delivery, "FAILED", message=MESSAGES["INTERNAL"])
            return
        connector = self.connectors.get(delivery["connector_id"])
        try:
            if connector is None or delivery["schema_version"] != "1.0":
                raise ConnectorFailure("UNSUPPORTED")
            context = await get_context(connection, delivery, employee)
            http_status = None
            async with asyncio.timeout(15):
                if hiring and delivery["operation_action"] == "PROVISION":
                    if not context.targets:
                        raise ConnectorFailure("MAPPING")
                    async for grant in connector.provision(context):
                        await save_grant(connection, delivery, grant)
                        http_status = grant.http_status
                elif exiting and delivery["operation_action"] == "REVOKE":
                    http_status = await connector.revoke(context)
                    await connection.execute(text("""
                        update public.access_grants
                        set grant_status = 'REVOKED', observed_state = 'REVOKED', has_drift = false,
                            revoked_at = now(), updated_at = now(), source_event_id = :event_id
                        where employee_id = :employee_id and connector_id = :connector_id
                          and grant_status <> 'REVOKED'
                    """), dict(delivery))
                else:
                    raise ConnectorFailure("UNSUPPORTED")
        except TimeoutError:
            await self.fail(connection, delivery, ConnectorFailure("TIMEOUT", retryable=True))
        except ConnectorFailure as error:
            await self.fail(connection, delivery, error)
        else:
            await finish(connection, delivery, "SUCCEEDED", http_status)

    @staticmethod
    async def fail(connection, delivery, error):
        should_retry = error.retryable and delivery["attempt_count"] < delivery["max_attempts"]
        await finish(
            connection, delivery, "RETRY_SCHEDULED" if should_retry else "FAILED",
            error.http_status, error.public_message,
        )

    async def refresh_pending(self):
        if not self.github.configured:
            return
        async with self.engine.begin() as connection:
            candidate = (await connection.execute(text("""
                select g.id, g.employee_id
                from public.access_grants g
                join public.employees e on e.id = g.employee_id
                join public.connectors c on c.id = g.connector_id
                join public.lifecycle_events ev on ev.id = g.source_event_id and ev.sequence_version = e.sequence_version
                where g.connector_id = 'github_org' and g.grant_status = 'PENDING_INVITE'
                  and c.status = 'ENABLED' and e.employment_status <> 'EXITED'
                  and (g.external_account_ref not like 'invite:%' or e.github_username is not null)
                  and g.updated_at <= now() - interval '20 seconds'
                order by g.updated_at, g.id limit 1
            """))).one_or_none()
            if candidate is None:
                return
            employee = (await connection.execute(
                EMPLOYEE, {"id": candidate.employee_id}
            )).mappings().one()
            if employee["employment_status"] == "EXITED":
                return
            detail = (await connection.execute(text("""
                select g.grant_name, g.external_account_ref
                from public.access_grants g
                join public.lifecycle_events ev on ev.id = g.source_event_id
                where g.id = :id and g.grant_status = 'PENDING_INVITE'
                  and ev.sequence_version = :sequence
                  and g.updated_at <= now() - interval '20 seconds'
            """), {"id": candidate.id, "sequence": employee["sequence_version"]})).one_or_none()
            if detail is None:
                return
            username = detail.external_account_ref
            if not valid_handle(username):
                username = employee["github_username"]
            active = False
            if valid_handle(username):
                try:
                    async with asyncio.timeout(8):
                        observed = await self.github.observe(detail.grant_name, username)
                    active = observed is not None and observed.status == "ACTIVE"
                except (TimeoutError, ConnectorFailure):
                    pass
            await connection.execute(text("""
                update public.access_grants
                set updated_at = now(),
                    grant_status = case when :active then 'ACTIVE' else grant_status end,
                    observed_state = case when :active then 'ACTIVE' else observed_state end,
                    external_account_ref = case when :active then :username else external_account_ref end
                where id = :id
            """), {"id": candidate.id, "active": active, "username": username})

    async def drain(self, *, max_items: int = 6, refresh: bool = False) -> int:
        processed = 0
        try:
            for _ in range(max_items):
                if not await self.process_next():
                    break
                processed += 1
            if refresh:
                await self.refresh_pending()
        except (SQLAlchemyError, OSError):
            logger.warning("The outbox worker could not complete a database operation.")
        except Exception:
            logger.error("The outbox worker encountered an unexpected error.")
        return processed

    async def run(self):
        while True:
            try:
                processed = await self.process_next()
                await self.refresh_pending()
                if processed:
                    continue
            except (SQLAlchemyError, OSError):
                logger.warning("The outbox worker could not complete a database operation.")
            except Exception:
                logger.error("The outbox worker encountered an unexpected error.")
            await asyncio.sleep(1)
