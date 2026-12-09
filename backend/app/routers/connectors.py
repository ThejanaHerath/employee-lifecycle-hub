from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import text

from ..auth import require_roles
from ..profiles import Profile
from .employees import EmployeeDatabase

router = APIRouter(prefix="/api/connectors", tags=["connectors"])
ITAdmin = Annotated[Profile, Depends(require_roles("IT_ADMIN"))]


@router.get("")
async def connectors(actor: ITAdmin, database: EmployeeDatabase):
    async with database.connect() as connection:
        result = await connection.execute(text("""
            select id, display_name, connector_kind, status, subscribed_events
            from public.connectors order by display_name, id
        """))
        return [dict(row) for row in result.mappings()]


@router.get("/mock-workspace/accounts")
async def workspace_accounts(actor: ITAdmin, database: EmployeeDatabase):
    async with database.connect() as connection:
        result = await connection.execute(text("""
            select e.id as employee_id, e.employee_code, e.full_name, e.work_email,
                case when bool_or(g.grant_status = 'ACTIVE') then 'ACTIVE' else 'DEACTIVATED' end
                    as account_status,
                jsonb_agg(jsonb_build_object('grant_name', g.grant_name, 'grant_status', g.grant_status)
                    order by g.grant_name) as grants
            from public.access_grants g
            join public.employees e on e.id = g.employee_id
            where g.connector_id = 'mock_workspace'
            group by e.id
            order by lower(e.full_name), e.id
        """))
        return [dict(row) for row in result.mappings()]
