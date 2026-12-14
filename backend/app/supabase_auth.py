import asyncio
import base64
import binascii
import json
from uuid import UUID

import httpx
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncEngine

from .auth_models import ResetCompletion, SessionTokens
from .auth_provider import (
    AuthProblem,
    auth_unavailable,
    invalid_credentials,
    invalid_recovery,
    invalid_session,
)
from .config import Settings
from .db import get_session_profile
from .mail_capture import CAPTURE_EMAILS, CapturedInbox
from .profiles import Profile


SESSION_PROFILE_TIMEOUT_SECONDS = 10


def token_claims(token: str) -> dict:
    # Used only after GoTrue has verified or issued this exact JWT.
    try:
        _, payload, _ = token.split(".")
        value = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        if isinstance(value, dict):
            return value
    except (ValueError, binascii.Error):
        pass
    raise invalid_session()


def used_auth_method(claims: dict, method: str) -> bool:
    methods = claims.get("amr")
    return isinstance(methods, list) and any(
        isinstance(item, dict) and item.get("method") == method for item in methods
    )


class SupabaseAuth:
    def __init__(
        self,
        settings: Settings,
        client: httpx.AsyncClient,
        engine: AsyncEngine,
        inbox: CapturedInbox | None = None,
    ):
        self.settings = settings
        self.client = client
        self.engine = engine
        self.inbox = inbox

    async def request(
        self, method: str, path: str, *, token: str | None = None, admin: bool = False, **kwargs
    ) -> httpx.Response:
        key = self.settings.supabase_secret_key if admin else self.settings.supabase_publishable_key
        api_key = key.get_secret_value()
        if not api_key:
            raise auth_unavailable()
        headers = {"apikey": api_key}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        elif api_key.startswith("eyJ"):
            headers["Authorization"] = f"Bearer {api_key}"
        try:
            return await self.client.request(method, path, headers=headers, **kwargs)
        except httpx.RequestError:
            raise auth_unavailable() from None

    async def password_grant(self, email: str, password: str) -> dict:
        response = await self.request(
            "POST", "token", params={"grant_type": "password"},
            json={"email": email, "password": password},
        )
        if response.status_code == 429:
            raise AuthProblem(429, "Too many attempts. Try again later.")
        if response.status_code in {400, 401, 403, 422}:
            raise invalid_credentials()
        if not response.is_success:
            raise auth_unavailable()
        return response.json()

    async def sign_in(self, email: str, password: str) -> SessionTokens:
        payload = await self.password_grant(email, password)
        try:
            await self.profile(payload["access_token"])
        except AuthProblem:
            await self.revoke(payload["access_token"], scope="local")
            raise
        return SessionTokens(
            access_token=payload["access_token"], refresh_token=payload["refresh_token"],
            mode="supabase",
        )

    async def profile(self, token: str) -> Profile:
        response = await self.request("GET", "user", token=token)
        if response.status_code in {400, 401, 403, 404, 422}:
            raise invalid_session()
        if not response.is_success:
            raise auth_unavailable()
        claims = token_claims(token)
        try:
            user_id = UUID(response.json()["id"])
            session_id = UUID(claims["session_id"])
            if UUID(claims["sub"]) != user_id or not used_auth_method(claims, "password"):
                raise invalid_session()
        except (ValueError, TypeError, KeyError):
            raise invalid_session() from None
        try:
            async with asyncio.timeout(SESSION_PROFILE_TIMEOUT_SECONDS):
                active, profile = await get_session_profile(self.engine, user_id, session_id)
        except (OSError, SQLAlchemyError):
            raise auth_unavailable() from None
        if not active:
            raise invalid_session()
        if profile is None:
            raise AuthProblem(403, "This account has no Lifecycle Hub role.")
        return profile

    async def revoke(self, token: str, scope: str) -> None:
        response = await self.request("POST", "logout", token=token, params={"scope": scope})
        if not response.is_success and response.status_code not in {401, 403, 404}:
            raise auth_unavailable()

    async def sign_out(self, token: str) -> None:
        await self.revoke(token, scope="local")

    async def request_reset(self, email: str, code_challenge: str) -> None:
        if self.inbox is not None and email in CAPTURE_EMAILS:
            response = await self.request(
                "POST", "admin/generate_link", admin=True,
                json={"type": "recovery", "email": email},
            )
            if response.is_success:
                self.inbox.deliver(email, response.json()["hashed_token"])
            return

        if self.inbox is None:
            await self.request(
                "POST", "recover", params={"redirect_to": self.settings.reset_url},
                json={"email": email, "code_challenge": code_challenge, "code_challenge_method": "s256"},
            )

    async def complete_reset(self, form: ResetCompletion) -> None:
        if form.token_hash is not None and self.inbox is not None:
            response = await self.request(
                "POST", "verify",
                json={"type": "recovery", "token_hash": form.token_hash.get_secret_value()},
            )
        elif form.code is not None and form.code_verifier is not None:
            response = await self.request(
                "POST", "token", params={"grant_type": "pkce"},
                json={
                    "auth_code": form.code.get_secret_value(),
                    "code_verifier": form.code_verifier.get_secret_value(),
                },
            )
        else:
            raise invalid_recovery()
        if response.status_code >= 500:
            raise auth_unavailable()
        if not response.is_success:
            raise invalid_recovery()
        token = response.json()["access_token"]
        if form.code is not None and not used_auth_method(token_claims(token), "recovery"):
            await self.revoke(token, scope="local")
            raise invalid_recovery()
        try:
            await self.update_password(token, form.new_password.get_secret_value())
        finally:
            # The recovery JWT stays on the server. GoTrue's password update revokes other sessions.
            await self.revoke(token, scope="local")

    async def update_password(
        self, token: str, password: str, current_password: str | None = None
    ) -> None:
        body = {"password": password}
        if current_password is not None:
            body["current_password"] = current_password
        response = await self.request("PUT", "user", token=token, json=body)
        if response.is_success:
            return
        if response.status_code == 429:
            raise AuthProblem(429, "Too many attempts. Try again later.")
        if response.status_code in {400, 401, 403, 422}:
            raise AuthProblem(400, "The password could not be updated. Check the requirements and try again.")
        raise auth_unavailable()

    async def change_password(
        self, token: str, profile: Profile, current_password: str, new_password: str
    ) -> None:
        try:
            login = await self.password_grant(profile.email, current_password)
        except AuthProblem as error:
            if error.status == 401:
                raise AuthProblem(400, "Current password is incorrect.") from None
            raise
        reauth_token = login["access_token"]
        try:
            if login["user"]["id"] != str(profile.user_id):
                raise invalid_session()
            await self.update_password(reauth_token, new_password, current_password)
        finally:
            await self.revoke(reauth_token, scope="local")
