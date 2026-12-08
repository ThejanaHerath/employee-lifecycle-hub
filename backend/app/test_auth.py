import hashlib
import hmac
import secrets
import time
from dataclasses import dataclass
from uuid import uuid4

from .auth_models import ResetCompletion, SessionTokens
from .auth_provider import AuthProblem, invalid_credentials, invalid_recovery, invalid_session
from .mail_capture import CapturedInbox
from .profiles import TEST_IDENTITIES, Profile


@dataclass
class DemoAccount:
    profile: Profile
    salt: bytes
    password_hash: bytes

    def hash_password(self, password: str) -> bytes:
        return hashlib.pbkdf2_hmac("sha256", password.encode(), self.salt, 120_000)

    def password_matches(self, password: str) -> bool:
        return hmac.compare_digest(self.hash_password(password), self.password_hash)


class DemoAuth:
    def __init__(self, password: str, inbox: CapturedInbox | None):
        if len(password) < 12 or len(password.encode()) > 72:
            raise ValueError("Set DEV_TEST_PASSWORD to a local test password of 12–72 bytes")
        self.inbox = inbox
        self.accounts = {}
        for email, name, role in TEST_IDENTITIES:
            account = DemoAccount(
                Profile(user_id=uuid4(), email=email, full_name=name, role=role),
                secrets.token_bytes(16),
                b"",
            )
            account.password_hash = account.hash_password(password)
            self.accounts[email] = account
        self.sessions: dict[str, tuple[str, float]] = {}
        self.reset_tokens: dict[str, tuple[str, float]] = {}

    async def sign_in(self, email: str, password: str) -> SessionTokens:
        account = self.accounts.get(email)
        check_account = account or next(iter(self.accounts.values()))
        if not check_account.password_matches(password) or account is None:
            raise invalid_credentials()
        now = time.monotonic()
        self.sessions = {key: value for key, value in self.sessions.items() if value[1] > now}
        token = secrets.token_urlsafe(32)
        self.sessions[token] = email, now + 3600
        return SessionTokens(access_token=token, mode="test")

    async def profile(self, token: str) -> Profile:
        session = self.sessions.get(token)
        if session is None or session[1] <= time.monotonic():
            self.sessions.pop(token, None)
            raise invalid_session()
        return self.accounts[session[0]].profile

    async def sign_out(self, token: str) -> None:
        self.sessions.pop(token, None)

    async def request_reset(self, email: str, code_challenge: str) -> None:
        if self.inbox is None or email not in self.accounts:
            return
        token = secrets.token_urlsafe(32)
        self.reset_tokens[email] = token, time.monotonic() + 900
        self.inbox.deliver(email, token)

    async def complete_reset(self, form: ResetCompletion) -> None:
        if form.token_hash is None or self.inbox is None:
            raise invalid_recovery()
        token = form.token_hash.get_secret_value()
        for email, (expected, expires_at) in self.reset_tokens.items():
            if expires_at > time.monotonic() and hmac.compare_digest(token.encode(), expected.encode()):
                self.set_password(email, form.new_password.get_secret_value())
                return
        raise invalid_recovery()

    def set_password(self, email: str, password: str) -> None:
        account = self.accounts[email]
        if account.password_matches(password):
            raise AuthProblem(400, "Choose a different password.")
        account.salt = secrets.token_bytes(16)
        account.password_hash = account.hash_password(password)
        self.reset_tokens.pop(email, None)
        self.sessions = {key: value for key, value in self.sessions.items() if value[0] != email}

    async def change_password(
        self, token: str, profile: Profile, current_password: str, new_password: str
    ) -> None:
        if not self.accounts[profile.email].password_matches(current_password):
            raise AuthProblem(400, "Current password is incorrect.")
        self.set_password(profile.email, new_password)
