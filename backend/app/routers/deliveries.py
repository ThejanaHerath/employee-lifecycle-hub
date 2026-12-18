from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import text

from ..auth import require_roles
from ..connectors.base import MESSAGES
from ..profiles import Profile
from .connectors import ITAdmin
from .employees import EmployeeDatabase

router = APIRouter(prefix="/api", tags=["deliveries"])
HR = Annotated[Profile, Depends(require_roles("HR"))]
SAFE_ERRORS = frozenset(MESSAGES.values())

EVENT_FIELDS = (
    "event_id", "event_type", "schema_version", "sequence_version", "occurred_at",
    "employee_id", "idempotency_key", "actor_user_id", "payload",
)


def public_delivery(row):
    item = dict(row)
    item["event"] = {key: item.pop(key) for key in EVENT_FIELDS}
    item["event_id"] = item["event"]["event_id"]
    stored_error = item["sanitized_error"]
    if stored_error and stored_error not in SAFE_ERRORS:
        item["sanitized_error"] = MESSAGES["INTERNAL"]
    return item


@router.get("/deliveries")
async def deliveries(
    request: Request,
    actor: ITAdmin,
    database: EmployeeDatabase,
    event_id: UUID | None = None,
    before: UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
):
    if request.app.state.outbox_inline_drain and request.app.state.outbox_worker is not None:
        await request.app.state.outbox_worker.drain(max_items=4, refresh=True)
    async with database.connect() as connection:
        result = await connection.execute(text("""
            select d.id, d.connector_id, c.display_name as connector_name, d.operation_action,
                   d.delivery_status, d.attempt_count, d.http_status, d.sanitized_error,
                   d.created_at, d.last_attempted_at, d.completed_at,
                   ev.id as event_id, ev.event_type, ev.schema_version, ev.sequence_version,
                   ev.occurred_at, ev.employee_id, ev.idempotency_key, ev.actor_user_id, ev.payload,
                   observed.grants as observed_access
            from public.event_deliveries d
            join public.lifecycle_events ev on ev.id = d.event_id
            join public.connectors c on c.id = d.connector_id
            left join lateral (
                select coalesce(jsonb_agg(jsonb_build_object(
                    'grant_name', g.grant_name, 'grant_status', g.grant_status,
                    'observed_state', case when g.observed_state in ('ACTIVE','PENDING_INVITE','REVOKED')
                        then g.observed_state end
                ) order by g.grant_name), '[]'::jsonb) as grants
                from public.access_grants g
                where g.employee_id = d.employee_id and g.connector_id = d.connector_id
            ) observed on true
            where (cast(:event_id as uuid) is null or d.event_id = :event_id)
              and (cast(:before as uuid) is null or (d.created_at, d.id) < (
                  select cursor_row.created_at, cursor_row.id
                  from public.event_deliveries cursor_row where cursor_row.id = :before
              ))
            order by d.created_at desc, d.id desc limit :limit
        """), {"event_id": event_id, "before": before, "limit": limit + 1})
        rows = result.mappings().all()
    return {
        "items": [public_delivery(row) for row in rows[:limit]],
        "next_cursor": rows[limit - 1]["id"] if len(rows) > limit else None,
    }


@router.post("/events/{event_id}/simulate-duplicate")
async def simulate_duplicate(event_id: UUID, actor: ITAdmin, database: EmployeeDatabase):
    async with database.begin() as connection:
        employee_id = await connection.scalar(text("""
            select employee_id from public.lifecycle_events where id = :event_id
        """), {"event_id": event_id})
        if employee_id is None:
            raise HTTPException(404, "Lifecycle event not found.")
        # Retry the same insertion using the original routing snapshot. No dispatch is
        # triggered and existing pending, failed or completed rows retain their state.
        result = await connection.execute(text("""
            with original as (
                select event_id, connector_id, employee_id, operation_action
                from public.event_deliveries where event_id = :event_id and not is_replay
            ), attempted as (
                insert into public.event_deliveries
                    (event_id, connector_id, employee_id, operation_action)
                select event_id, connector_id, employee_id, operation_action from original
                on conflict (connector_id, event_id) where is_replay = false do nothing
                returning id
            )
            select (select count(*) from original) - (select count(*) from attempted)
        """), {"event_id": event_id})
        ignored = result.scalar_one()
        outcome = "DUPLICATE_IGNORED" if ignored else "NO_DELIVERIES"
        await connection.execute(text("""
            insert into public.audit_logs (actor_user_id, actor_label, employee_id, event_id, action, outcome)
            values (:actor, :label, :employee_id, :event_id, 'outbox.simulate_duplicate', :outcome)
        """), {
            "actor": actor.user_id, "label": actor.full_name, "employee_id": employee_id,
            "event_id": event_id, "outcome": outcome,
        })
    return {"outcome": outcome, "duplicates_ignored": ignored}


@router.get("/employees/{employee_id}/setup-progress")
async def setup_progress(employee_id: UUID, request: Request, actor: HR, database: EmployeeDatabase):
    if request.app.state.outbox_inline_drain and request.app.state.outbox_worker is not None:
        await request.app.state.outbox_worker.drain(max_items=4, refresh=True)
    async with database.connect() as connection:
        employee = (await connection.execute(text("""
            select employment_status, sequence_version from public.employees where id = :id
        """), {"id": employee_id})).one_or_none()
        if employee is None:
            raise HTTPException(404, "Employee record not found.")
        result = await connection.execute(text("""
            select d.connector_id, c.display_name as connector_name, d.delivery_status,
                   coalesce(observed.statuses, array[]::text[]) as statuses
            from public.lifecycle_events ev
            join public.event_deliveries d on d.event_id = ev.id and not d.is_replay
            join public.connectors c on c.id = d.connector_id
            left join lateral (
                select array_agg(g.grant_status) as statuses from public.access_grants g
                where g.employee_id = d.employee_id and g.connector_id = d.connector_id
            ) observed on true
            where ev.employee_id = :id and ev.sequence_version = :version
              and ev.event_type in ('employee.hired', 'employee.exited')
            order by c.display_name, d.connector_id
        """), {"id": employee_id, "version": employee.sequence_version})
        platform_rows = result.mappings().all()
    exiting = employee.employment_status == "EXITED"
    platforms = []
    for platform in platform_rows:
        dispatch = platform["delivery_status"]
        statuses = platform["statuses"]
        badge = "PENDING"
        if dispatch == "FAILED":
            badge = "FAILED"
        elif dispatch == "SUCCEEDED":
            if exiting and all(status == "REVOKED" for status in statuses):
                badge = "COMPLETE"
            elif not exiting and statuses and all(status == "ACTIVE" for status in statuses):
                badge = "COMPLETE"
        platforms.append({
            "connector_id": platform["connector_id"], "connector_name": platform["connector_name"],
            "status": badge,
        })
    return {"phase": "OFFBOARDING" if exiting else "ONBOARDING", "platforms": platforms}
