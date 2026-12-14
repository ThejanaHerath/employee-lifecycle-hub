import asyncio
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine

from .profiles import Profile


def database_loop_factory() -> asyncio.AbstractEventLoop:
    # psycopg cannot use the Windows Proactor loop selected by Uvicorn's single-process default.
    return asyncio.SelectorEventLoop()


def create_database_engine(database_url: str) -> AsyncEngine:
    scheme, url = database_url.split("://", maxsplit=1)
    if scheme not in {"postgres", "postgresql", "postgresql+psycopg"}:
        raise ValueError("DATABASE_URL must use PostgreSQL")
    # Supabase's transaction pooler requires client-side prepared statements to be disabled.
    return create_async_engine(
        f"postgresql+psycopg://{url}",
        pool_pre_ping=True,
        hide_parameters=True,
        connect_args={"prepare_threshold": None, "sslmode": "require", "connect_timeout": 8},
    )


async def get_session_profile(
    engine: AsyncEngine, user_id: UUID, session_id: UUID
) -> tuple[bool, Profile | None]:
    statement = text("""
        select p.user_id, p.email, p.full_name, p.role, p.employee_id
        from auth.sessions as s
        left join public.user_profiles as p on p.user_id = s.user_id
        where s.id = :session_id and s.user_id = :user_id
          and (s.not_after is null or s.not_after > now())
    """)
    async with engine.connect() as connection:
        result = await connection.execute(
            statement, {"user_id": user_id, "session_id": session_id}
        )
        row = result.mappings().one_or_none()
    if row is None:
        return False, None
    return True, Profile.model_validate(row) if row["user_id"] is not None else None
