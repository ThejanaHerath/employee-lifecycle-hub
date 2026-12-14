import asyncio
import base64
import json
from unittest.mock import AsyncMock
from uuid import uuid4

import httpx
import pytest
import uvicorn

from app.auth_models import ResetCompletion
from app.auth_provider import AuthProblem
from app.config import Settings
from app.mail_capture import CapturedInbox
from app.profiles import Profile
from app.supabase_auth import SupabaseAuth


def test_uvicorn_can_start_a_psycopg_compatible_loop():
    config = uvicorn.Config("app.main:app", loop="app.db:database_loop_factory")

    async def running_loop():
        return asyncio.get_running_loop()

    with asyncio.Runner(loop_factory=config.get_loop_factory()) as runner:
        assert isinstance(runner.run(running_loop()), asyncio.SelectorEventLoop)


def provider_token(user_id, session_id, method):
    claims = {"sub": str(user_id), "session_id": str(session_id), "amr": [{"method": method}]}
    return "verified." + base64.urlsafe_b64encode(json.dumps(claims).encode()).decode() + ".signature"


def test_live_role_checks_go_through_auth_and_active_database_session(monkeypatch):
    user_id, session_id = uuid4(), uuid4()
    token = provider_token(user_id, session_id, "password")
    profile = Profile(user_id=user_id, email="hr@surge-demo.test", full_name="Test User", role="HR")
    engine = object()
    read_profile = AsyncMock(side_effect=[(True, profile), (False, None)])
    monkeypatch.setattr("app.supabase_auth.get_session_profile", read_profile)

    def auth_server(request):
        assert (request.method, request.url.path) == ("GET", "/auth/v1/user")
        assert request.headers["Authorization"] == f"Bearer {token}"
        return httpx.Response(200, json={"id": str(user_id), "user_metadata": {"role": "IT_ADMIN"}})

    async def exercise():
        settings = Settings(_env_file=None, supabase_publishable_key="sb_publishable_fixture")
        async with httpx.AsyncClient(
            base_url="https://project.example/auth/v1/", transport=httpx.MockTransport(auth_server)
        ) as client:
            auth = SupabaseAuth(settings, client, engine)
            assert (await auth.profile(token)).role == "HR"
            with pytest.raises(AuthProblem) as rejected:
                await auth.profile(token)
            assert rejected.value.status == 401
            read_profile.assert_awaited_with(engine, user_id, session_id)

    asyncio.run(exercise())


def test_hosted_sign_in_revokes_session_when_profile_database_times_out(monkeypatch):
    user_id = uuid4()
    token = provider_token(user_id, uuid4(), "password")
    calls = []

    async def stalled_database(*_):
        await asyncio.Event().wait()

    monkeypatch.setattr("app.supabase_auth.get_session_profile", stalled_database)
    monkeypatch.setattr("app.supabase_auth.SESSION_PROFILE_TIMEOUT_SECONDS", 0.01)

    def auth_server(request):
        path = request.url.path
        calls.append(path)
        if path.endswith("/token"):
            return httpx.Response(200, json={"access_token": token})
        if path.endswith("/user"):
            return httpx.Response(200, json={"id": str(user_id)})
        assert path.endswith("/logout") and request.url.params["scope"] == "local"
        return httpx.Response(204)

    async def exercise():
        settings = Settings(_env_file=None, supabase_publishable_key="sb_publishable_fixture")
        async with httpx.AsyncClient(
            base_url="https://project.example/auth/v1/", transport=httpx.MockTransport(auth_server)
        ) as client:
            auth = SupabaseAuth(settings, client, object())
            with pytest.raises(AuthProblem) as unavailable:
                await auth.sign_in("hr@surge-demo.test", "test-only-password")
            assert unavailable.value.status == 503

    asyncio.run(exercise())

    assert calls == ["/auth/v1/token", "/auth/v1/user", "/auth/v1/logout"]


@pytest.mark.parametrize("method", ["recovery", "oauth"])
def test_hosted_pkce_reset_only_accepts_recovery_codes(method):
    token = provider_token(uuid4(), uuid4(), method)
    calls = []

    def auth_server(request):
        path = request.url.path
        calls.append((request.method, path))
        if path.endswith("/recover"):
            assert request.url.params["redirect_to"] == "http://localhost:5173/reset-password"
            assert json.loads(request.content)["code_challenge_method"] == "s256"
            return httpx.Response(200, json={})
        if path.endswith("/token"):
            assert request.url.params["grant_type"] == "pkce"
            assert json.loads(request.content)["code_verifier"] == "a" * 43
            return httpx.Response(200, json={"access_token": token})
        if path.endswith("/user"):
            assert request.headers["Authorization"] == f"Bearer {token}"
            return httpx.Response(200, json={})
        assert path.endswith("/logout") and request.url.params["scope"] == "local"
        return httpx.Response(204)

    async def exercise():
        settings = Settings(_env_file=None, supabase_publishable_key="sb_publishable_fixture")
        async with httpx.AsyncClient(
            base_url="https://project.example/auth/v1/", transport=httpx.MockTransport(auth_server)
        ) as client:
            auth = SupabaseAuth(settings, client, object())
            await auth.request_reset("test@example.com", "b" * 43)
            reset = ResetCompletion(
                code="one-time-authorization-code", code_verifier="a" * 43,
                new_password="new-test-passphrase",
            )
            if method == "recovery":
                await auth.complete_reset(reset)
            else:
                with pytest.raises(AuthProblem) as rejected:
                    await auth.complete_reset(reset)
                assert rejected.value.status == 400

    asyncio.run(exercise())
    assert (("PUT", "/auth/v1/user") in calls) is (method == "recovery")
    assert calls[-1] == ("POST", "/auth/v1/logout")


def test_capture_uses_admin_link_generation_without_sending_email(tmp_path):
    requests = []

    def auth_server(request):
        requests.append(request)
        assert request.url.path == "/auth/v1/admin/generate_link"
        assert request.headers["apikey"] == "sb_secret_fixture"
        assert json.loads(request.content) == {"type": "recovery", "email": "hr@surge-demo.test"}
        return httpx.Response(200, json={"hashed_token": "fixture-recovery-credential"})

    async def exercise():
        settings = Settings(
            _env_file=None, supabase_publishable_key="sb_publishable_fixture",
            supabase_secret_key="sb_secret_fixture",
        )
        async with httpx.AsyncClient(
            base_url="https://project.example/auth/v1/", transport=httpx.MockTransport(auth_server)
        ) as client:
            inbox = CapturedInbox(tmp_path, settings.reset_url)
            auth = SupabaseAuth(settings, client, object(), inbox)
            await auth.request_reset("hr@surge-demo.test", "b" * 43)
            await auth.request_reset("unapproved@example.com", "b" * 43)

    asyncio.run(exercise())
    assert len(requests) == 1
    message = (tmp_path / "hr@surge-demo.test.html").read_text(encoding="utf-8")
    assert "/reset-password#token_hash=fixture-recovery-credential" in message
