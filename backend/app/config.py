"""Runtime settings, read from the environment or backend/.env."""

from functools import lru_cache
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _async_postgres_url(url: str) -> str:
    """Accept a Neon/libpq URL and make it usable by the async engine.

    Neon copies `postgresql://...?sslmode=require&channel_binding=require`.
    SQLAlchemy needs the async driver name, and asyncpg does not know the
    libpq-only query parameters, so rename or drop them.
    """
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        url = "postgresql+asyncpg://" + url[len("postgresql://") :]
    if not url.startswith("postgresql+asyncpg://"):
        return url

    parts = urlsplit(url)
    query: list[tuple[str, str]] = []
    for key, value in parse_qsl(parts.query, keep_blank_values=True):
        if key == "sslmode":
            # libpq mode names mean the same thing to asyncpg.
            key, value = "ssl", value
        elif key in {"channel_binding", "options", "target_session_attrs"}:
            continue
        query.append((key, value))
    return urlunsplit(parts._replace(query=urlencode(query)))


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Genda API"
    environment: str = "development"

    # Where `python -m app.cli serve` listens. 0.0.0.0 lets a phone on the
    # same Wi-Fi reach the API; use 127.0.0.1 to keep it on this computer only.
    api_host: str = "0.0.0.0"
    api_port: int = 8000

    database_url: str = "sqlite+aiosqlite:///./genda.db"

    @field_validator("database_url")
    @classmethod
    def _normalize_database_url(cls, value: str) -> str:
        return _async_postgres_url(value.strip())

    jwt_secret: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expires_days: int = 30

    otp_length: int = 6
    otp_ttl_seconds: int = 300
    otp_max_attempts: int = 5
    allow_dev_otp: bool = True

    # Login code request limits. They protect the SMS credit.
    otp_cooldown_seconds: int = 60
    otp_phone_max_per_hour: int = 5
    otp_phone_max_per_day: int = 12
    otp_ip_max_per_hour: int = 30
    # True behind a proxy (Render, Fly): read the client IP from X-Forwarded-For.
    trust_proxy_headers: bool = False

    commission_rate: float = 0.18

    # Sent (sent.dm) SMS API, version 3. The code goes out through an approved
    # template. Leave the key or the template empty to stay in dev mode.
    sent_api_key: str = ""
    sent_template_id: str = ""  # template UUID or slug
    sent_template_var: str = "code"  # template variable that takes the code
    sent_base_url: str = "https://api.sent.dm/v3"
    sent_sandbox: bool = False

    cors_origins: str = "*"

    @property
    def sms_configured(self) -> bool:
        return bool(self.sent_api_key.strip() and self.sent_template_id.strip())

    @property
    def cors_origin_list(self) -> list[str]:
        if self.cors_origins.strip() == "*":
            return ["*"]
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
