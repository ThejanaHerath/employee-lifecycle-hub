import json
from datetime import date
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncConnection, AsyncEngine

from .employee_models import DirectoryEntry, DirectoryPage, Employee, HireRequest
from .profiles import Profile

DETAIL = text("""
    select e.id, e.employee_code, e.full_name, e.work_email, e.github_username,
           e.jira_account_id, e.job_role, e.department_team, e.manager_id,
           m.full_name as manager_name, e.employment_status, e.is_manager,
           e.start_date, e.leave_start_date, e.exit_date, e.sequence_version,
           e.created_by, e.created_at, e.updated_at
    from public.employees e
    left join public.employees m on m.id = e.manager_id
    where e.id = :employee_id
""")


async def employee_detail(connection: AsyncConnection, employee_id: UUID) -> Employee:
    result = await connection.execute(DETAIL, {"employee_id": employee_id})
    row = result.mappings().one_or_none()
    if row is None:
        raise HTTPException(404, "Employee record not found.")
    return Employee.model_validate(row)


async def search_directory(
    engine: AsyncEngine,
    query: str,
    limit: int,
    after: UUID | None,
    *,
    managers_only: bool = False,
) -> DirectoryPage:
    escaped = query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    search = text("""
        select id, employee_code, full_name, work_email, job_role, department_team,
               employment_status, is_manager
        from public.employees
        where (full_name ilike :pattern or work_email ilike :pattern)
          and (not :managers_only or (is_manager = true and employment_status <> 'EXITED'))
          and (cast(:after as uuid) is null or (lower(full_name), id) > (
              select lower(cursor_row.full_name), cursor_row.id
              from public.employees cursor_row where cursor_row.id = :after
          ))
        order by lower(full_name), id
        limit :limit
    """)
    async with engine.connect() as connection:
        result = await connection.execute(search, {
            "pattern": f"%{escaped}%",
            "managers_only": managers_only,
            "limit": limit + 1,
            "after": after,
        })
        rows = result.mappings().all()
    return DirectoryPage(
        items=[DirectoryEntry.model_validate(row) for row in rows[:limit]],
        next_cursor=rows[limit - 1]["id"] if len(rows) > limit else None,
    )


def employment_snapshot(employee: Employee) -> dict[str, str]:
    return {
        "employment_status": employee.employment_status,
        "job_role": employee.job_role,
        "department_team": employee.department_team,
    }


async def write_lifecycle_event(
    connection: AsyncConnection, employee: Employee, actor: Profile, previous: Employee | None,
) -> None:
    event_type = "employee.hired" if previous is None else "employee.exited"
    action = "PROVISION" if previous is None else "REVOKE"
    payload = {
        "employee_code": employee.employee_code,
        "work_email": employee.work_email,
        "github_username": employee.github_username,
        "job_role": employee.job_role,
        "department_team": employee.department_team,
        "previous": employment_snapshot(previous) if previous else None,
        "current": employment_snapshot(employee),
    }
    if employee.exit_date is not None:
        payload["current"]["exit_date"] = employee.exit_date.isoformat()

    params = {
        "employee_id": employee.id,
        "event_type": event_type,
        "sequence_version": employee.sequence_version,
        "idempotency_key": f"emp:{employee.id}:seq:{employee.sequence_version}:{event_type}",
        "actor_user_id": actor.user_id,
        "payload": json.dumps(payload),
    }
    result = await connection.execute(text("""
        insert into public.lifecycle_events
            (employee_id, event_type, schema_version, sequence_version, idempotency_key, actor_user_id, payload)
        values (:employee_id, :event_type, '1.0', :sequence_version, :idempotency_key, :actor_user_id,
                cast(:payload as jsonb))
        returning id
    """), params)
    event_id = result.scalar_one()
    await connection.execute(text("""
        insert into public.event_deliveries
            (event_id, connector_id, employee_id, operation_action)
        select :event_id, id, :employee_id, :operation_action
        from public.connectors
        where status = 'ENABLED' and :event_type = any(subscribed_events)
    """), {**params, "event_id": event_id, "operation_action": action})
    await connection.execute(text("""
        insert into public.audit_logs
            (actor_user_id, actor_label, employee_id, event_id, action, outcome, details)
        values (:actor_user_id, :actor_label, :employee_id, :event_id, :event_type, 'SUCCEEDED',
                cast(:details as jsonb))
    """), {
        **params,
        "event_id": event_id,
        "actor_label": actor.full_name,
        "details": json.dumps({"sequence_version": employee.sequence_version}),
    })


async def register_hire(engine: AsyncEngine, hire: HireRequest, actor: Profile) -> Employee:
    try:
        async with engine.begin() as connection:
            # Existing records can predate email normalization. The database's unique key
            # still resolves a concurrent insert of the same normalized address.
            duplicate = await connection.scalar(text("""
                select exists(select 1 from public.employees where lower(work_email) = :email)
            """), {"email": hire.work_email})
            if duplicate:
                raise HTTPException(409, "An employee with that work email already exists.")
            if hire.manager_id is not None:
                manager = (await connection.execute(text("""
                    select is_manager, employment_status
                    from public.employees
                    where id = :manager_id
                """), {"manager_id": hire.manager_id})).mappings().one_or_none()
                if manager is None:
                    raise HTTPException(422, "Select an existing department manager.")
                if not manager["is_manager"]:
                    raise HTTPException(
                        422, "Only designated department managers can be assigned as a manager.",
                    )
                if manager["employment_status"] == "EXITED":
                    raise HTTPException(422, "An exited manager cannot be assigned to a new hire.")
            result = await connection.execute(text("""
                insert into public.employees
                    (employee_code, full_name, work_email, github_username, jira_account_id, job_role,
                     department_team, manager_id, start_date, employment_status, sequence_version, created_by)
                values (:employee_code, :full_name, :work_email, :github_username, :jira_account_id, :job_role,
                        :department_team, :manager_id, :start_date, 'ACTIVE', 1, :actor_user_id)
                returning id
            """), {**hire.model_dump(), "actor_user_id": actor.user_id})
            employee = await employee_detail(connection, result.scalar_one())
            await write_lifecycle_event(connection, employee, actor, previous=None)
        return employee
    except IntegrityError as error:
        constraint = getattr(getattr(error.orig, "diag", None), "constraint_name", None)
        if constraint == "employees_work_email_key":
            raise HTTPException(409, "An employee with that work email already exists.") from None
        if constraint == "employees_employee_code_key":
            raise HTTPException(409, "An employee with that employee code already exists.") from None
        if constraint == "employees_manager_id_fkey":
            raise HTTPException(422, "Select an existing employee as manager.") from None
        raise


async def record_exit(
    engine: AsyncEngine, employee_id: UUID, exit_date: date, actor: Profile,
) -> Employee:
    async with engine.begin() as connection:
        # Serialize edits to the employee, including competing exits, until the outbox commits.
        locked = await connection.scalar(text("""
            select id from public.employees where id = :employee_id for update
        """), {"employee_id": employee_id})
        if locked is None:
            raise HTTPException(404, "Employee record not found.")
        previous = await employee_detail(connection, employee_id)
        if previous.employment_status == "EXITED":
            raise HTTPException(409, "This employee already has a recorded exit.")
        if exit_date < previous.start_date:
            raise HTTPException(422, "The exit date cannot be before the employee's start date.")
        await connection.execute(text("""
            update public.employees
            set employment_status = 'EXITED', exit_date = :exit_date,
                sequence_version = sequence_version + 1, updated_at = now()
            where id = :employee_id
        """), {"employee_id": employee_id, "exit_date": exit_date})
        employee = await employee_detail(connection, employee_id)
        await write_lifecycle_event(connection, employee, actor, previous)
    return employee
