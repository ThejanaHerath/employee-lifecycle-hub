import re
from urllib.parse import quote

import httpx

from .base import ConnectorFailure, DeliveryContext, Grant

GITHUB_API = "https://api.github.com"
HANDLE = re.compile(r"[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*")


def valid_handle(value: str | None) -> bool:
    return bool(value and len(value) <= 39 and HANDLE.fullmatch(value))


def deliverable_email(value: str) -> bool:
    domain = value.rpartition("@")[2].lower()
    return "." in domain and not domain.endswith((".test", ".example", ".invalid", ".localhost"))


class GitHubOrgConnector:
    def __init__(self, client: httpx.AsyncClient, organization: str, token: str):
        self.client = client
        self.organization = organization.strip()
        self.token = token.strip()

    @property
    def configured(self) -> bool:
        return valid_handle(self.organization) and bool(self.token)

    async def request(self, method, path, *, allow_missing=False, **kwargs) -> httpx.Response:
        if not self.configured:
            raise ConnectorFailure("CONFIG")
        try:
            response = await self.client.request(
                method, f"{GITHUB_API}/orgs/{self.organization}/{path}",
                headers={
                    "Authorization": f"Bearer {self.token}",
                    "Accept": "application/vnd.github+json",
                    "X-GitHub-Api-Version": "2026-03-10",
                },
                follow_redirects=False,
                **kwargs,
            )
        except httpx.TimeoutException:
            raise ConnectorFailure("TIMEOUT", retryable=True) from None
        except (httpx.RequestError, UnicodeError):
            raise ConnectorFailure("GITHUB_UNAVAILABLE", retryable=True) from None
        status = response.status_code
        if response.is_success or (status == 404 and allow_missing):
            return response
        if status == 429 or (status == 403 and (
            response.headers.get("X-RateLimit-Remaining") == "0" or "Retry-After" in response.headers
        )):
            raise ConnectorFailure("RATE_LIMIT", status, retryable=True)
        if status >= 500:
            raise ConnectorFailure("GITHUB_UNAVAILABLE", status, retryable=True)
        if status in {401, 403}:
            raise ConnectorFailure("GITHUB_AUTH", status)
        if status == 404:
            raise ConnectorFailure("GITHUB_TARGET", status)
        raise ConnectorFailure("GITHUB_REJECTED", status)

    @staticmethod
    def payload(response, shape):
        try:
            data = response.json()
        except ValueError:
            raise ConnectorFailure("GITHUB_RESPONSE", response.status_code) from None
        if not isinstance(data, shape):
            raise ConnectorFailure("GITHUB_RESPONSE", response.status_code)
        return data

    @staticmethod
    def positive_id(data, status):
        identifier = data.get("id") if isinstance(data, dict) else None
        if type(identifier) is not int or identifier < 1:
            raise ConnectorFailure("GITHUB_RESPONSE", status)
        return identifier

    async def page_items(self, path):
        for page in range(1, 26):
            response = await self.request("GET", path, params={"per_page": 100, "page": page})
            for item in self.payload(response, list):
                if isinstance(item, dict):
                    yield item
            if "next" not in response.links:
                return
        raise ConnectorFailure("GITHUB_RESPONSE")

    async def pending_invitation(self, identifier=None, username=None, email=None):
        async for invite in self.page_items("invitations"):
            if (
                (identifier and invite.get("id") == identifier)
                or (username and str(invite.get("login") or "").casefold() == username.casefold())
                or (email and str(invite.get("email") or "").casefold() == email.casefold())
            ):
                return self.positive_id(invite, 200)
        return None

    @staticmethod
    def team_path(team):
        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,99}", team):
            raise ConnectorFailure("GITHUB_TARGET")
        return f"teams/{quote(team, safe='')}"

    def membership_path(self, team, username):
        if not valid_handle(username):
            raise ConnectorFailure("IDENTITY")
        return f"{self.team_path(team)}/memberships/{username}"

    def membership_grant(self, team, username, response):
        state = self.payload(response, dict).get("state")
        if state not in {"active", "pending"}:
            raise ConnectorFailure("GITHUB_RESPONSE", response.status_code)
        return Grant(team, username, "ACTIVE" if state == "active" else "PENDING_INVITE", response.status_code)

    async def observe(self, team, username):
        response = await self.request("GET", self.membership_path(team, username), allow_missing=True)
        if response.status_code != 404:
            return self.membership_grant(team, username, response)
        return None

    async def provision(self, context: DeliveryContext):
        if not self.configured:
            raise ConnectorFailure("CONFIG")
        if not context.targets:
            raise ConnectorFailure("MAPPING")
        username = context.github_username
        if valid_handle(username):
            for team in context.targets:
                existing = await self.observe(team, username)
                if existing is not None:
                    yield existing
                    continue
                response = await self.request(
                    "PUT", self.membership_path(team, username), json={"role": "member"}
                )
                yield self.membership_grant(team, username, response)
            return

        if not deliverable_email(context.work_email):
            raise ConnectorFailure("IDENTITY")
        teams = []
        for team in context.targets:
            response = await self.request("GET", self.team_path(team))
            teams.append(self.positive_id(self.payload(response, dict), response.status_code))
        invite = await self.pending_invitation(email=context.work_email)
        status = 200
        if invite is not None:
            invited_teams = {
                self.positive_id(team, 200) async for team in self.page_items(f"invitations/{invite}/teams")
            }
            if not set(teams).issubset(invited_teams):
                raise ConnectorFailure("INVITE_CONFLICT")
        else:
            response = await self.request("POST", "invitations", json={
                "email": context.work_email, "role": "direct_member", "team_ids": teams,
            })
            invite = self.positive_id(self.payload(response, dict), response.status_code)
            status = response.status_code
        for team in context.targets:
            yield Grant(team, f"invite:{invite}", "PENDING_INVITE", status)

    async def revoke(self, context: DeliveryContext) -> int | None:
        if not context.grants and not context.attempted_provision:
            return None
        if not self.configured:
            raise ConnectorFailure("CONFIG")
        handles = {grant.account_ref for grant in context.grants if valid_handle(grant.account_ref)}
        invite_ids = {
            int(grant.account_ref[7:]) for grant in context.grants
            if re.fullmatch(r"invite:[0-9]+", grant.account_ref)
        }
        username = context.github_username if valid_handle(context.github_username) else None
        pending_grant = any(grant.status == "PENDING_INVITE" for grant in context.grants)
        status = None
        if invite_ids or pending_grant or not context.grants:
            invites = set()
            for identifier in invite_ids or {None}:
                invite = await self.pending_invitation(identifier, username, context.work_email)
                if invite is not None:
                    invites.add(invite)
            if not context.grants:
                verified = set()
                for invite in invites:
                    async for team in self.page_items(f"invitations/{invite}/teams"):
                        if team.get("slug") in context.targets:
                            verified.add(invite)
                            break
                invites = verified
            for invitation in invites:
                response = await self.request("DELETE", f"invitations/{invitation}", allow_missing=True)
                if response.status_code == 404 and not username:
                    raise ConnectorFailure("INVITATION")
                status = response.status_code
            if invite_ids - invites and not username:
                raise ConnectorFailure("INVITATION")
            if username and (invite_ids or invites):
                handles.add(username)
        if not context.grants and username:
            for team in context.targets:
                if await self.observe(team, username) is not None:
                    handles.add(username)
                    break
        for handle in sorted(handles):
            response = await self.request("DELETE", f"members/{handle}", allow_missing=True)
            status = response.status_code
        return status
