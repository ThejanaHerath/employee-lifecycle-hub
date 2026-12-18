from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy.ext.asyncio import AsyncEngine

from ..auth import require_roles
from ..employee_models import DirectoryPage, Employee, ExitRequest, HireRequest
from ..employees import employee_detail, record_exit, register_hire, search_directory
from ..profiles import Profile

router = APIRouter(prefix="/api/employees", tags=["employees"])
HRProfile = Annotated[Profile, Depends(require_roles("HR"))]


def get_employee_database(request: Request) -> AsyncEngine:
    if request.app.state.database is None:
        raise HTTPException(503, "The employee database is unavailable.")
    return request.app.state.database


EmployeeDatabase = Annotated[AsyncEngine, Depends(get_employee_database)]


@router.post("", response_model=Employee, status_code=201)
async def hire_employee(
    form: HireRequest, request: Request, response: Response, actor: HRProfile, database: EmployeeDatabase,
) -> Employee:
    employee = await register_hire(database, form, actor)
    if request.app.state.outbox_inline_drain and request.app.state.outbox_worker is not None:
        await request.app.state.outbox_worker.drain(max_items=6)
    response.headers["Location"] = f"/api/employees/{employee.id}"
    return employee


@router.get("", response_model=DirectoryPage)
async def list_employees(
    actor: HRProfile,
    database: EmployeeDatabase,
    q: Annotated[str, Query(max_length=200)] = "",
    limit: Annotated[int, Query(ge=1, le=50)] = 25,
    after: UUID | None = None,
    managers_only: bool = False,
) -> DirectoryPage:
    return await search_directory(
        database, q.strip(), limit, after, managers_only=managers_only,
    )


@router.get("/{employee_id}", response_model=Employee)
async def get_employee(employee_id: UUID, actor: HRProfile, database: EmployeeDatabase) -> Employee:
    async with database.connect() as connection:
        return await employee_detail(connection, employee_id)


@router.post("/{employee_id}/exit", response_model=Employee)
async def exit_employee(
    employee_id: UUID, form: ExitRequest, request: Request, actor: HRProfile, database: EmployeeDatabase,
) -> Employee:
    employee = await record_exit(database, employee_id, form.exit_date, actor)
    if request.app.state.outbox_inline_drain and request.app.state.outbox_worker is not None:
        await request.app.state.outbox_worker.drain(max_items=6)
    return employee
