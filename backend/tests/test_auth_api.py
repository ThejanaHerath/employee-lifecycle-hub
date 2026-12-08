import re
from typing import Annotated
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi import Depends
from fastapi.testclient import TestClient

from app.auth import require_roles
from app.config import Settings
from app.main import create_app
from app.profiles import TEST_IDENTITIES, Profile

EMAIL = "hr@surge-demo.test"
UNKNOWN = "unknown@surge-demo.test"
PASSWORD = "Test-only-password-42"
NEW_PASSWORD = "Fresh-test-password-51"


@pytest.fixture
def hub(tmp_path):
    app = create_app(Settings(
        _env_file=None,
        auth_mode="test",
        dev_mail_capture=True,
        dev_mail_directory=tmp_path,
        dev_test_password=PASSWORD,
    ))

    @app.get("/tests/hr-only")
    def hr_only(profile: Annotated[Profile, Depends(require_roles("HR"))]):
        return {"role": profile.role}

    with TestClient(app, base_url="http://localhost:8000", client=("127.0.0.1", 42000)) as client:
        yield client, tmp_path


def sign_in(client, email=EMAIL, password=PASSWORD):
    return client.post("/api/auth/sign-in", json={"email": email, "password": password})


def auth_header(client, email=EMAIL):
    response = sign_in(client, email)
    assert response.status_code == 200
    return {"Authorization": "Bearer " + response.json()["access_token"]}


def request_reset(client, email=EMAIL):
    return client.post("/api/auth/forgot-password", json={"email": email, "code_challenge": "a" * 43})


def capture_proof(inbox):
    html = (inbox / f"{EMAIL}.html").read_text(encoding="utf-8")
    url = urlsplit(re.search(r'href="([^"]+)"', html).group(1))
    assert (url.scheme, url.netloc, url.path) == ("http", "localhost:5173", "/reset-password")
    assert not url.query
    return parse_qs(url.fragment)["token_hash"][0]


def reset_password(client, proof, password=NEW_PASSWORD):
    return client.post("/api/auth/reset-password", json={"token_hash": proof, "new_password": password})


def change_password(client, headers=None, current=PASSWORD):
    return client.post(
        "/api/auth/change-password",
        headers=headers,
        json={"current_password": current, "new_password": NEW_PASSWORD},
    )


@pytest.mark.parametrize(("email", "name", "role"), TEST_IDENTITIES)
def test_tc_auth_01_sign_in_uses_profile_for_all_six_roles(hub, email, name, role):
    client, _ = hub
    headers = auth_header(client, email)
    profile = client.get("/api/auth/me", headers=headers)
    assert profile.status_code == 200
    assert profile.headers["Cache-Control"] == "no-store"
    assert (profile.json()["full_name"], profile.json()["role"]) == (name, role)
    guarded = client.get("/tests/hr-only", headers={**headers, "X-User-Role": "HR"})
    assert guarded.status_code == (200 if role == "HR" else 403)


def test_tc_auth_02_invalid_credentials_do_not_enumerate_accounts(hub):
    client, _ = hub
    existing = sign_in(client, password="wrong password")
    unknown = sign_in(client, email=UNKNOWN, password="wrong password")
    assert existing.status_code == unknown.status_code == 401
    assert existing.json() == unknown.json()


def test_tc_auth_03_missing_or_invalid_bearer_is_denied(hub):
    client, _ = hub
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer fake"}).status_code == 401


def test_tc_auth_04_signed_out_session_cannot_be_reused(hub):
    client, _ = hub
    headers = auth_header(client)
    other_session = auth_header(client)
    assert client.post("/api/auth/sign-out", headers=headers).status_code == 204
    assert client.get("/api/auth/me", headers=headers).status_code == 401
    assert client.get("/api/auth/me", headers=other_session).status_code == 200


def test_tc_auth_05_captures_reset_without_returning_or_logging_credential(hub, caplog, capsys):
    client, inbox = hub
    response = request_reset(client)
    assert response.status_code == 202
    proof = capture_proof(inbox)
    emitted = capsys.readouterr()
    assert proof not in response.text + caplog.text + emitted.out + emitted.err
    assert response.headers["Cache-Control"] == "no-store"
    assert client.get("/api/auth/inbox").status_code == 404


def test_tc_auth_06_known_and_unknown_email_receive_identical_confirmation(hub):
    client, inbox = hub
    existing = request_reset(client)
    unknown = request_reset(client, UNKNOWN)
    assert existing.status_code == unknown.status_code == 202
    assert existing.json() == unknown.json()
    assert not (inbox / f"{UNKNOWN}.html").exists()


def test_tc_auth_07_rate_limit_applies_without_account_lookup(hub):
    client, _ = hub
    for _ in range(3):
        assert request_reset(client, UNKNOWN).status_code == 202
    response = request_reset(client, UNKNOWN)
    assert response.status_code == 429
    assert int(response.headers["Retry-After"]) > 0


def test_tc_auth_08_reset_is_bound_to_account_and_revokes_its_sessions(hub):
    client, inbox = hub
    hr_session = auth_header(client)
    other_hr_session = auth_header(client)
    it_session = auth_header(client, "it@surge-demo.test")
    assert request_reset(client).status_code == 202
    assert reset_password(client, capture_proof(inbox)).status_code == 204
    assert client.get("/api/auth/me", headers=hr_session).status_code == 401
    assert client.get("/api/auth/me", headers=other_hr_session).status_code == 401
    assert client.get("/api/auth/me", headers=it_session).status_code == 200


def test_tc_auth_09_expired_reset_link_is_rejected(hub):
    client, inbox = hub
    request_reset(client)
    proof = capture_proof(inbox)
    client.app.state.auth_provider.reset_tokens[EMAIL] = (proof, 0)
    assert reset_password(client, proof).status_code == 400
    assert sign_in(client).status_code == 200


def test_tc_auth_10_reset_link_is_single_use(hub):
    client, inbox = hub
    request_reset(client)
    proof = capture_proof(inbox)
    assert reset_password(client, proof).status_code == 204
    assert reset_password(client, proof, "Another-password-234").status_code == 400


def test_tc_auth_11_reset_rejects_old_password_and_redacts_validation_errors(hub):
    client, inbox = hub
    request_reset(client)
    proof = capture_proof(inbox)
    invalid = reset_password(client, proof, "abc123")
    assert invalid.status_code == 422
    assert "abc123" not in invalid.text and proof not in invalid.text
    assert reset_password(client, proof).status_code == 204
    assert sign_in(client).status_code == 401
    assert sign_in(client, password=NEW_PASSWORD).status_code == 200


def test_tc_auth_12_change_flow_can_sign_in_then_verify_current_password(hub):
    client, _ = hub
    headers = auth_header(client)
    assert client.get("/api/auth/me", headers=headers).status_code == 200
    assert change_password(client, headers).status_code == 204


def test_tc_auth_13_password_change_invalidates_old_credentials(hub):
    client, _ = hub
    assert change_password(client, auth_header(client)).status_code == 204
    assert sign_in(client).status_code == 401
    assert sign_in(client, password=NEW_PASSWORD).status_code == 200


def test_tc_auth_14_wrong_current_password_leaves_credentials_unchanged(hub):
    client, _ = hub
    response = change_password(client, auth_header(client), current="wrong password")
    assert response.status_code == 400
    assert sign_in(client).status_code == 200
    assert sign_in(client, password=NEW_PASSWORD).status_code == 401


def test_tc_auth_15_unauthenticated_password_change_is_denied(hub):
    client, _ = hub
    assert change_password(client).status_code == 401
    assert sign_in(client).status_code == 200
