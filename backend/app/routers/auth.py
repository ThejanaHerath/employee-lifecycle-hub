import logging
import time
from math import ceil
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response

from ..auth import AuthenticatedUser, Provider, current_user
from ..auth_models import PasswordChange, ResetCompletion, ResetRequest, SessionTokens, SignIn
from ..auth_provider import AuthProblem, AuthProvider
from ..profiles import Profile

router = APIRouter(prefix="/api/auth", tags=["auth"])
logger = logging.getLogger(__name__)
CurrentUser = Annotated[AuthenticatedUser, Depends(current_user)]
RESET_MESSAGE = "If an account exists for that email, password reset instructions will be sent."


class RecoveryRateLimit:
    def __init__(self, window_seconds: int = 900):
        self.window_seconds = window_seconds
        self.deadline = 0.0
        self.counts: dict[tuple[str, ...], int] = {}

    def check(self, ip: str, email: str) -> None:
        now = time.monotonic()
        if now >= self.deadline:
            self.counts.clear()
            self.deadline = now + self.window_seconds
        quotas = ((("ip", ip), 12), (("email", email), 5), (("pair", ip, email), 3))
        if len(self.counts) >= 20_000 or any(self.counts.get(key, 0) >= limit for key, limit in quotas):
            raise AuthProblem(
                429, "Too many reset requests. Try again later.",
                {"Retry-After": str(ceil(self.deadline - now))},
            )
        for key, _ in quotas:
            self.counts[key] = self.counts.get(key, 0) + 1


async def send_recovery(provider: AuthProvider, form: ResetRequest) -> None:
    try:
        await provider.request_reset(form.email, form.code_challenge)
    except (AuthProblem, OSError, ValueError, KeyError):
        logger.warning("A password recovery request could not be dispatched.")


@router.post("/sign-in", response_model=SessionTokens)
async def sign_in(form: SignIn, provider: Provider) -> SessionTokens:
    return await provider.sign_in(form.email, form.password.get_secret_value())


@router.get("/me", response_model=Profile)
async def me(user: CurrentUser) -> Profile:
    return user.profile


@router.post("/sign-out", status_code=204)
async def sign_out(user: CurrentUser, provider: Provider) -> Response:
    await provider.sign_out(user.token)
    return Response(status_code=204)


@router.post("/forgot-password", status_code=202)
async def forgot_password(
    form: ResetRequest, request: Request, tasks: BackgroundTasks, provider: Provider
) -> dict[str, str]:
    ip = request.client.host if request.client else "unknown"
    request.app.state.recovery_limit.check(ip, form.email)
    tasks.add_task(send_recovery, provider, form)
    return {"message": RESET_MESSAGE}


@router.post("/reset-password", status_code=204)
async def reset_password(form: ResetCompletion, provider: Provider) -> Response:
    await provider.complete_reset(form)
    return Response(status_code=204)


@router.post("/change-password", status_code=204)
async def change_password(
    form: PasswordChange, user: CurrentUser, provider: Provider
) -> Response:
    await provider.change_password(
        user.token, user.profile, form.current_password.get_secret_value(),
        form.new_password.get_secret_value(),
    )
    return Response(status_code=204)
