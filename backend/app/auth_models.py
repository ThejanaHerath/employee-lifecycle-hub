from typing import Annotated, Literal

from email_validator import EmailNotValidError, validate_email
from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    SecretStr,
    StringConstraints,
    field_validator,
    model_validator,
)


def normalize_email(value: str) -> str:
    try:
        return validate_email(value, check_deliverability=False, test_environment=True).normalized.lower()
    except EmailNotValidError:
        raise ValueError("Enter a valid work email address") from None


def validate_new_password(value: SecretStr) -> SecretStr:
    password = value.get_secret_value()
    if len(password) < 12 or len(password.encode("utf-8")) > 72:
        raise ValueError("Use at least 12 characters and at most 72 UTF-8 bytes")
    return value


class AuthInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    @field_validator("password", "current_password", check_fields=False)
    @classmethod
    def validate_existing_password(cls, value: SecretStr) -> SecretStr:
        if not 1 <= len(value.get_secret_value().encode("utf-8")) <= 72:
            raise ValueError("Enter a valid password")
        return value


WorkEmail = Annotated[str, StringConstraints(max_length=254), AfterValidator(normalize_email)]
NewPassword = Annotated[SecretStr, AfterValidator(validate_new_password)]
PKCEVerifier = Annotated[SecretStr, Field(min_length=43, max_length=128)]
RecoveryCode = Annotated[SecretStr, Field(min_length=8, max_length=512)]


class SignIn(AuthInput):
    email: WorkEmail
    password: SecretStr


class ResetRequest(AuthInput):
    email: WorkEmail
    code_challenge: Annotated[str, StringConstraints(pattern=r"^[a-zA-Z0-9_-]{43}$")]


class ResetCompletion(AuthInput):
    new_password: NewPassword
    code: RecoveryCode | None = None
    code_verifier: PKCEVerifier | None = None
    token_hash: RecoveryCode | None = None

    @model_validator(mode="after")
    def check_recovery_proof(self):
        if self.token_hash is not None:
            if self.code is None and self.code_verifier is None:
                return self
        elif self.code is not None and self.code_verifier is not None:
            return self
        raise ValueError("A password reset link is required")


class PasswordChange(AuthInput):
    current_password: SecretStr
    new_password: NewPassword

    @model_validator(mode="after")
    def check_for_new_password(self):
        if self.current_password == self.new_password:
            raise ValueError("Choose a different password")
        return self


class SessionTokens(BaseModel):
    access_token: str
    refresh_token: str | None = None
    mode: Literal["supabase", "test"]
