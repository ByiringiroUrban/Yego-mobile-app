"""Password-free auth: one-time codes plus signed bearer tokens."""

from __future__ import annotations

import datetime as dt
import hashlib
import hmac

import jwt

from app.config import settings
from app.timeutil import utcnow


def hash_code(phone: str, code: str) -> str:
    payload = f"{phone}:{code}:{settings.jwt_secret}".encode()
    return hashlib.sha256(payload).hexdigest()


def code_matches(phone: str, code: str, stored_hash: str) -> bool:
    """Compare in constant time, so a guess cannot be timed."""
    return hmac.compare_digest(hash_code(phone, code), stored_hash)


def create_token(user_id: str) -> tuple[str, dt.datetime]:
    expires_at = utcnow() + dt.timedelta(days=settings.jwt_expires_days)
    token = jwt.encode(
        {"sub": user_id, "exp": expires_at},
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )
    return token, expires_at


def decode_token(token: str) -> dict:
    """Raises jwt.PyJWTError when the token is invalid or expired."""
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])


def normalize_phone(raw: str) -> str:
    """Keep the last 9 digits and add the Rwandan country code."""
    digits = "".join(ch for ch in raw if ch.isdigit())
    if digits.startswith("250") and len(digits) > 9:
        digits = digits[-9:]
    if len(digits) < 8:
        raise ValueError("Enter a valid phone number.")
    return f"+250{digits[-9:]}"
