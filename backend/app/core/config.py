"""Application settings, read from environment variables (see ../.env.example)."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"
    database_url: str = Field(..., description="SQLAlchemy URL, e.g. postgresql+psycopg://user:pass@db:5432/portfolio")

    # Auth
    secret_key: str = Field(..., min_length=32)
    access_token_expire_minutes: int = 480
    cookie_secure: bool = True
    cookie_name: str = "portfolio_admin"

    # Only used to create the first admin account when none exists yet.
    admin_username: str | None = None
    admin_password: str | None = None

    # Uploads are stored in the database. upload_dir is only read once, by migration 0006, to
    # import files saved on disk by older versions.
    upload_dir: Path = Path("/app/uploads")
    max_upload_mb: int = 8

    # Comma separated list; empty because the browser talks to the API through the Next.js proxy.
    cors_origins: str = ""

    @field_validator("database_url")
    @classmethod
    def _normalise_driver(cls, v: str) -> str:
        # Accept plain postgres:// URLs (as many hosts provide) and use psycopg 3.
        for prefix in ("postgres://", "postgresql://"):
            if v.startswith(prefix):
                return "postgresql+psycopg://" + v[len(prefix):]
        return v

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
