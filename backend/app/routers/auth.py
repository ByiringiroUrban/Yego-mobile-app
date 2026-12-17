"""Phone login with a one-time code, and the current profile."""

from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import geo, serializers
from app.config import settings
from app.db import get_session
from app.deps import get_current_user
from app.models import OtpCode, OtpRequest, User
from app.ratelimit import client_ip, enforce_otp_limits, record_otp_request
from app.schemas import AuthOut, OkOut, RequestOtpIn, RequestOtpOut, UpdateMeIn, UserOut, VerifyOtpIn
from app.security import code_matches, create_token, hash_code, normalize_phone
from app.sms import send_otp_sms
from app.timeutil import as_utc, utcnow

router = APIRouter(prefix="/auth", tags=["auth"])

AVATAR_COLORS = ["#0C6B58", "#2F6FE0", "#6D45D9", "#DE9416", "#0A5749"]


def _phone(raw: str) -> str:
    try:
        return normalize_phone(raw)
    except ValueError as error:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(error))


async def _user_for(session: AsyncSession, phone: str, role: str) -> User:
    """The account for this phone. It is made on the first correct code."""
    user = (await session.execute(select(User).where(User.phone == phone))).scalar_one_or_none()
    if user is None:
        driver = role == "driver"
        user = User(
            id=geo.create_id("drv" if driver else "psg"),
            phone=phone,
            full_name="Genda driver" if driver else "Genda rider",
            role=role,
            is_driver=driver,
            verification_status="pending" if driver else "unverified",
            avatar_color=AVATAR_COLORS[len(phone) % len(AVATAR_COLORS)],
            member_since=utcnow().strftime("%B %Y"),
            languages=["en"],
        )
        session.add(user)
    elif role == "driver" and not user.is_driver:
        user.is_driver = True
        user.role = "driver"
        if user.verification_status == "unverified":
            user.verification_status = "pending"
    return user


@router.post("/request-otp", response_model=RequestOtpOut)
async def request_otp(
    payload: RequestOtpIn,
    request: Request,
    session: AsyncSession = Depends(get_session),
) -> RequestOtpOut:
    phone = _phone(payload.phone)
    role = payload.role if payload.role in {"passenger", "driver"} else "passenger"

    # Stop repeat requests before any SMS is paid for.
    ip = client_ip(request)
    await enforce_otp_limits(session, phone, ip)

    code = geo.otp_digits(settings.otp_length)
    now = utcnow()

    # One live code per phone.
    await session.execute(delete(OtpCode).where(OtpCode.phone == phone, OtpCode.consumed_at.is_(None)))
    session.add(
        OtpCode(
            id=geo.create_id("otp"),
            phone=phone,
            role=role,
            code_hash=hash_code(phone, code),
            created_at=now,
            expires_at=now + dt.timedelta(seconds=settings.otp_ttl_seconds),
        )
    )
    request_id = geo.create_id("otpr")
    await record_otp_request(session, request_id, phone, ip)
    await session.commit()

    sent = await send_otp_sms(phone, code)
    if not sent and not settings.allow_dev_otp:
        # No code reached the phone. Drop the code and the request record, so
        # the user can try again at once and the SMS balance was not charged.
        await session.execute(delete(OtpCode).where(OtpCode.phone == phone, OtpCode.consumed_at.is_(None)))
        await session.execute(delete(OtpRequest).where(OtpRequest.id == request_id))
        await session.commit()
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            "Could not send the code by SMS. Try again in a moment.",
        )

    dev_code = code if (settings.allow_dev_otp and not sent) else None

    return RequestOtpOut(
        ok=True,
        expires_in_sec=settings.otp_ttl_seconds,
        sms_sent=sent,
        dev_code=dev_code,
    )


@router.post("/verify-otp", response_model=AuthOut)
async def verify_otp(payload: VerifyOtpIn, session: AsyncSession = Depends(get_session)) -> AuthOut:
    phone = _phone(payload.phone)

    record = (
        await session.execute(
            select(OtpCode)
            .where(OtpCode.phone == phone, OtpCode.consumed_at.is_(None))
            .order_by(OtpCode.created_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()

    if record is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Request a new code.")

    now = utcnow()
    if as_utc(record.expires_at) < now:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That code has expired. Request a new one.")

    if record.attempts >= settings.otp_max_attempts:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many attempts. Request a new code.")

    if not code_matches(phone, payload.code.strip(), record.code_hash):
        record.attempts += 1
        await session.commit()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That code is not correct.")

    record.consumed_at = now
    user = await _user_for(session, phone, record.role)
    await session.commit()

    token, expires_at = create_token(user.id)
    return AuthOut(token=token, expires_at=serializers.iso(expires_at) or "", user=serializers.user_out(user))


@router.get("/me", response_model=UserOut)
async def read_me(user: User = Depends(get_current_user)) -> UserOut:
    return UserOut(**serializers.user_out(user))


@router.patch("/me", response_model=UserOut)
async def update_me(
    payload: UpdateMeIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserOut:
    if payload.full_name is not None:
        name = payload.full_name.strip()
        if len(name) < 3:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Please enter your full name.")
        user.full_name = name
    if payload.email is not None:
        user.email = payload.email.strip() or None
    if payload.languages is not None:
        user.languages = payload.languages

    await session.commit()
    return UserOut(**serializers.user_out(user))


@router.post("/sign-out", response_model=OkOut)
async def sign_out() -> OkOut:
    """Tokens are stateless; the app deletes its copy."""
    return OkOut()
