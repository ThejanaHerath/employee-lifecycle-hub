from collections.abc import Callable
from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .auth_provider import AuthProblem, AuthProvider, auth_unavailable, invalid_session
from .profiles import Profile, Role

bearer = HTTPBearer(auto_error=False)


@dataclass
class AuthenticatedUser:
    profile: Profile
    token: str


def get_auth_provider(request: Request) -> AuthProvider:
    if request.app.state.auth_provider is None:
        raise auth_unavailable()
    return request.app.state.auth_provider


Provider = Annotated[AuthProvider, Depends(get_auth_provider)]


async def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    request: Request,
) -> AuthenticatedUser:
    if not credentials or len(credentials.credentials) > 8192:
        raise invalid_session()
    provider = get_auth_provider(request)
    return AuthenticatedUser(await provider.profile(credentials.credentials), credentials.credentials)


def require_roles(*roles: Role) -> Callable:
    async def check_role(user: Annotated[AuthenticatedUser, Depends(current_user)]) -> Profile:
        if user.profile.role not in roles:
            raise AuthProblem(403, "Your role does not have access to this resource.")
        return user.profile

    return check_role
