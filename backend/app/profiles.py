from typing import Literal
from uuid import UUID

from pydantic import BaseModel

Role = Literal["HR", "IT_ADMIN", "AUDITOR", "MANAGER", "EMPLOYEE", "PAYROLL_ADMIN"]


class Profile(BaseModel):
    user_id: UUID
    email: str
    full_name: str
    role: Role
    employee_id: UUID | None = None


TEST_IDENTITIES: tuple[tuple[str, str, Role], ...] = (
    ("hr@surge-demo.test", "Nadeesha Perera", "HR"),
    ("it@surge-demo.test", "Kavindu Silva", "IT_ADMIN"),
    ("auditor@surge-demo.test", "Dilani Fernando", "AUDITOR"),
    ("manager@surge-demo.test", "Roshan Jayawardena", "MANAGER"),
    ("employee@surge-demo.test", "Amaya Bandara", "EMPLOYEE"),
    ("payroll@surge-demo.test", "Chaminda Rajapakse", "PAYROLL_ADMIN"),
)
