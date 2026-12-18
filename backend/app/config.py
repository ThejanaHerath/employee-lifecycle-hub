from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", extra="ignore",
        hide_input_in_errors=True,
    )

    supabase_url: str = ""
    supabase_publishable_key: SecretStr = SecretStr("")
    supabase_secret_key: SecretStr = SecretStr("")
    database_url: SecretStr = SecretStr("")
    frontend_origin: str = "http://localhost:5173"
    auth_mode: Literal["supabase", "test"] = "supabase"
    dev_mail_capture: bool = False
    dev_mail_directory: Path = BACKEND_DIR / ".dev-mail"
    dev_test_password: SecretStr = SecretStr("")
    github_test_org: str = ""
    github_org_token: SecretStr = SecretStr("")
    outbox_worker_enabled: bool = True
    outbox_inline_drain: bool = False

    @model_validator(mode="after")
    def validate_local_modes(self):
        origin = urlsplit(self.frontend_origin)
        if (
            origin.scheme not in {"http", "https"}
            or not origin.hostname
            or origin.username
            or origin.password
            or origin.path
            or origin.query
            or origin.fragment
        ):
            raise ValueError("FRONTEND_ORIGIN must be an HTTP origin without a trailing slash")
        if self.auth_mode == "test" or self.dev_mail_capture:
            if origin.hostname not in {"localhost", "127.0.0.1", "::1"}:
                raise ValueError("Test auth and captured mail require a loopback frontend origin")
        return self

    @property
    def reset_url(self) -> str:
        return f"{self.frontend_origin}/reset-password"

    @property
    def live_auth_configured(self) -> bool:
        return all((
            self.supabase_url,
            self.supabase_publishable_key.get_secret_value(),
            self.database_url.get_secret_value(),
        ))
