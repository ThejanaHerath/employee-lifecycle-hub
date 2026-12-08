from typing import Protocol

from .auth_models import ResetCompletion, SessionTokens
from .profiles import Profile


class AuthProblem(Exception):
    def __init__(self, status: int, public_message: str, headers: dict[str, str] | None = None):
        self.status = status
        self.public_message = public_message
        self.headers = headers


def invalid_session() -> AuthProblem:
    return AuthProblem(401, "Sign in to continue.", {"WWW-Authenticate": "Bearer"})


def invalid_credentials() -> AuthProblem:
    return AuthProblem(401, "Email or password is incorrect.")


def invalid_recovery() -> AuthProblem:
    return AuthProblem(400, "This reset link is invalid or expired. Request a new link.")


def auth_unavailable() -> AuthProblem:
    return AuthProblem(503, "Authentication is temporarily unavailable.")


class AuthProvider(Protocol):
    async def sign_in(self, email: str, password: str) -> SessionTokens: ...
    async def profile(self, token: str) -> Profile: ...
    async def sign_out(self, token: str) -> None: ...
    async def request_reset(self, email: str, code_challenge: str) -> None: ...
    async def complete_reset(self, form: ResetCompletion) -> None: ...
    async def change_password(
        self, token: str, profile: Profile, current_password: str, new_password: str
    ) -> None: ...
