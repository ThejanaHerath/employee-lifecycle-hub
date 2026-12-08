import argparse
import asyncio
from getpass import getpass
from uuid import UUID

import httpx
from pydantic import SecretStr
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .auth_models import validate_new_password
from .auth_provider import AuthProblem
from .config import Settings
from .db import create_database_engine, database_loop_factory
from .profiles import TEST_IDENTITIES
from .supabase_auth import SupabaseAuth


async def seed_accounts(settings: Settings) -> None:
    if not settings.live_auth_configured or not settings.supabase_secret_key.get_secret_value():
        raise ValueError("Configure the Supabase keys and DATABASE_URL in backend/.env first.")

    engine = create_database_engine(settings.database_url.get_secret_value())
    try:
        async with httpx.AsyncClient(
            base_url=f"{settings.supabase_url.rstrip('/')}/auth/v1/", timeout=10
        ) as client:
            auth = SupabaseAuth(settings, client, engine)
            for email, name, role in TEST_IDENTITIES:
                async with engine.connect() as connection:
                    result = await connection.execute(
                        text("select id from auth.users where lower(email) = :email"),
                        {"email": email},
                    )
                    user_id = result.scalar_one_or_none()
                if user_id is None:
                    password = getpass(f"Initial password for {email}: ")
                    validate_new_password(SecretStr(password))
                    if getpass("Confirm initial password: ") != password:
                        raise ValueError("Passwords did not match.")
                    created = await auth.request(
                        "POST", "admin/users", admin=True,
                        json={"email": email, "password": password, "email_confirm": True},
                    )
                    if not created.is_success:
                        raise ValueError(f"Supabase rejected account creation for {email}.")
                    user_id = UUID(created.json()["id"])
                async with engine.begin() as connection:
                    await connection.execute(
                        text("""
                            insert into public.user_profiles (user_id, email, full_name, role)
                            values (:user_id, :email, :full_name, :role)
                            on conflict (user_id) do update set email = excluded.email,
                                full_name = excluded.full_name, role = excluded.role, updated_at = now()
                        """),
                        {"user_id": user_id, "email": email, "full_name": name, "role": role},
                    )
                print(f"Synced {email} ({role}).")
    finally:
        await engine.dispose()


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed the six synthetic Lifecycle Hub identities.")
    parser.add_argument("--apply", action="store_true", help="Create or sync users on the configured project.")
    if not parser.parse_args().apply:
        for email, _, role in TEST_IDENTITIES:
            print(f"{email} ({role})")
        return
    try:
        with asyncio.Runner(loop_factory=database_loop_factory) as runner:
            runner.run(seed_accounts(Settings()))
    except (AuthProblem, KeyError, OSError, SQLAlchemyError, ValueError):
        raise SystemExit("Seeding stopped. Check the backend settings and retry. Existing accounts are reused.") from None


if __name__ == "__main__":
    main()
