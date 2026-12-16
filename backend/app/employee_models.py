from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, StringConstraints

from .auth_models import WorkEmail

EmployeeField = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
EmployeeCode = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40, to_upper=True)]
GitHubUsername = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=39, pattern=r"^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$")
]
EmploymentStatus = Literal["ACTIVE", "ON_LEAVE", "EXITED"]


class HireRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    employee_code: EmployeeCode
    full_name: EmployeeField
    work_email: WorkEmail
    github_username: GitHubUsername | None = None
    jira_account_id: EmployeeField | None = None
    job_role: EmployeeField
    department_team: EmployeeField
    manager_id: UUID | None = None
    start_date: date


class ExitRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    exit_date: date


class DirectoryEntry(BaseModel):
    id: UUID
    employee_code: str
    full_name: str
    work_email: str
    job_role: str
    department_team: str
    employment_status: EmploymentStatus
    is_manager: bool = False


class Employee(DirectoryEntry):
    github_username: str | None
    jira_account_id: str | None
    manager_id: UUID | None
    manager_name: str | None
    start_date: date
    leave_start_date: date | None
    exit_date: date | None
    sequence_version: int
    created_by: UUID | None
    created_at: datetime
    updated_at: datetime


class DirectoryPage(BaseModel):
    items: list[DirectoryEntry]
    next_cursor: UUID | None
