from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Protocol
from uuid import UUID


MESSAGES = {
    "CONFIG": "GitHub test organization or credentials are missing or invalid.",
    "IDENTITY": "Provide a GitHub username or a deliverable test email.",
    "INVITATION": "The email invitation can no longer be verified. Provide the GitHub username.",
    "INVITE_CONFLICT": "An existing GitHub invitation does not include the mapped teams.",
    "MAPPING": "No active access mapping matches the employee.",
    "UNSUPPORTED": "This connector or operation is unavailable in Sprint 1.",
    "GITHUB_AUTH": "GitHub denied the request. Check the test organization and token permissions.",
    "GITHUB_TARGET": "GitHub could not find the configured organization, team or account.",
    "GITHUB_REJECTED": "GitHub rejected the request. Check the mapped team and account.",
    "GITHUB_UNAVAILABLE": "GitHub is temporarily unavailable.",
    "GITHUB_RESPONSE": "GitHub returned an unexpected response.",
    "RATE_LIMIT": "GitHub rate limited the request.",
    "MOCK_UNAVAILABLE": "Mock Workspace is temporarily unavailable.",
    "TIMEOUT": "The connector request timed out.",
    "INTERNAL": "The connector could not complete the operation.",
}


class ConnectorFailure(Exception):
    def __init__(self, code: str, http_status: int | None = None, *, retryable: bool = False):
        self.public_message = MESSAGES[code]
        super().__init__(self.public_message)
        self.http_status = http_status
        self.retryable = retryable


@dataclass(frozen=True)
class Grant:
    name: str
    account_ref: str
    status: str
    http_status: int | None = None


@dataclass(frozen=True)
class DeliveryContext:
    employee_id: UUID
    work_email: str
    github_username: str | None
    targets: tuple[str, ...]
    grants: tuple[Grant, ...]
    attempted_provision: bool
    fault_mode: str | None


class BaseConnector(Protocol):
    def provision(self, context: DeliveryContext) -> AsyncIterator[Grant]: ...

    async def revoke(self, context: DeliveryContext) -> int | None: ...
