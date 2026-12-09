"""Send the login code by SMS.

Uses the Sent (sent.dm) HTTP API. When no keys are set the code is not sent and
callers fall back to the dev mode code in the response.
"""

from __future__ import annotations

import logging

import httpx

from app.config import settings

log = logging.getLogger("genda.sms")


class SmsError(RuntimeError):
    pass


async def send_otp_sms(phone: str, code: str) -> bool:
    """Return True when the message was accepted by the provider."""
    if not settings.sms_configured:
        log.info("SMS not configured, code for %s is %s", phone, code)
        return False

    body = f"Your Genda code is {code}. It expires in {settings.otp_ttl_seconds // 60} minutes."
    payload = {"to": phone, "message": body, "channel": "sms"}
    headers = {
        "Authorization": f"Bearer {settings.sent_api_key}",
        "X-Project-ID": settings.sent_project_id,
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(f"{settings.sent_base_url.rstrip('/')}/messages", json=payload, headers=headers)
            response.raise_for_status()
    except httpx.HTTPError as error:
        log.warning("SMS send failed for %s: %s", phone, error)
        return False

    return True
