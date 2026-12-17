"""Send the login code by SMS.

Uses the Sent (sent.dm) v3 HTTP API: POST {base_url}/messages with the API key
in the `x-api-key` header. The code fills one variable in an approved Sent
template. When the key or the template is not set, the code is not sent and
callers fall back to the dev mode code in the response.
"""

from __future__ import annotations

import logging
import re

import httpx

from app.config import settings

log = logging.getLogger("genda.sms")

_UUID = re.compile(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")


class SmsError(RuntimeError):
    pass


def _template_ref(template_id: str) -> dict:
    """Sent takes a template by UUID (`id`) or by slug."""
    value = template_id.strip()
    if _UUID.match(value):
        return {"id": value}
    return {"slug": value}


def build_payload(phone: str, code: str) -> dict:
    """The JSON body for POST /messages: one SMS, one template."""
    template = _template_ref(settings.sent_template_id)
    template["parameters"] = {settings.sent_template_var: code}
    payload: dict = {
        "to": [phone],
        "channel": ["sms"],
        "template": template,
    }
    if settings.sent_sandbox:
        payload["sandbox"] = True
    return payload


def _error_detail(response: httpx.Response) -> str:
    try:
        error = response.json().get("error") or {}
        code = error.get("code", "")
        message = error.get("message", "")
        if code or message:
            return f"{code} {message}".strip()
    except ValueError:
        pass
    return response.text[:200]


async def send_otp_sms(phone: str, code: str) -> bool:
    """Return True when the provider accepted the message for sending."""
    if not settings.sms_configured:
        log.info("SMS not configured, code for %s is %s", phone, code)
        return False

    headers = {
        "x-api-key": settings.sent_api_key.strip(),
        "Content-Type": "application/json",
    }
    url = f"{settings.sent_base_url.rstrip('/')}/messages"

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(url, json=build_payload(phone, code), headers=headers)
    except httpx.HTTPError as error:
        log.warning("SMS send failed for %s: %s", phone, error)
        return False

    if response.status_code >= 400:
        log.warning("SMS send failed for %s: HTTP %s %s", phone, response.status_code, _error_detail(response))
        return False

    return True
