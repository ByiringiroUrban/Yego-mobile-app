"""Limits on how often one phone or one IP may ask for a login code.

Each request is written to `otp_requests`. A repeat request for the same phone
inside the cooldown, or more than the allowed number in an hour or a day, gets
HTTP 429 with a `Retry-After` header. The limits come from the settings.
"""

from __future__ import annotations

import datetime as dt

from fastapi import HTTPException, Request, status
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import OtpRequest
from app.timeutil import as_utc, utcnow

HOUR = dt.timedelta(hours=1)
DAY = dt.timedelta(days=1)


def client_ip(request: Request) -> str | None:
    """The caller's address. Behind a proxy, the first X-Forwarded-For entry."""
    if settings.trust_proxy_headers:
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            return forwarded.split(",")[0].strip()
        real_ip = request.headers.get("x-real-ip", "")
        if real_ip:
            return real_ip.strip()
    return request.client.host if request.client else None


def _too_many(seconds: int, message: str) -> HTTPException:
    return HTTPException(
        status.HTTP_429_TOO_MANY_REQUESTS,
        detail=message,
        headers={"Retry-After": str(max(1, int(seconds)))},
    )


async def _count(session: AsyncSession, column, value: str, since: dt.datetime) -> int:
    total = await session.execute(
        select(func.count()).select_from(OtpRequest).where(OtpRequest.created_at >= since, column == value)
    )
    return total.scalar_one()


async def enforce_otp_limits(session: AsyncSession, phone: str, ip: str | None) -> None:
    now = utcnow()
    cooldown = max(0, settings.otp_cooldown_seconds)

    # One code per phone per cooldown.
    if cooldown:
        last = (
            await session.execute(
                select(OtpRequest.created_at)
                .where(OtpRequest.phone == phone)
                .order_by(OtpRequest.created_at.desc())
                .limit(1)
            )
        ).scalar_one_or_none()
        if last is not None:
            wait = (as_utc(last) + dt.timedelta(seconds=cooldown) - now).total_seconds()
            if wait > 0:
                raise _too_many(wait, f"Please wait {int(wait) + 1} seconds before you ask for another code.")

    hourly = await _count(session, OtpRequest.phone, phone, now - HOUR)
    if hourly >= settings.otp_phone_max_per_hour:
        raise _too_many(
            HOUR.total_seconds(),
            "Too many code requests for this number. Try again later.",
        )

    daily = await _count(session, OtpRequest.phone, phone, now - DAY)
    if daily >= settings.otp_phone_max_per_day:
        raise _too_many(
            DAY.total_seconds(),
            "Too many code requests for this number today. Try again tomorrow.",
        )

    if ip:
        per_ip = await _count(session, OtpRequest.ip, ip, now - HOUR)
        if per_ip >= settings.otp_ip_max_per_hour:
            raise _too_many(
                HOUR.total_seconds(),
                "Too many code requests from this network. Try again later.",
            )


async def record_otp_request(session: AsyncSession, request_id: str, phone: str, ip: str | None) -> None:
    """Log the request and drop rows that no limit needs any more."""
    now = utcnow()
    await session.execute(delete(OtpRequest).where(OtpRequest.created_at < now - DAY))
    session.add(OtpRequest(id=request_id, phone=phone, ip=ip))
