"""Small helpers: ids, haversine distance and trip duration.

The numbers here match src/utils/geo.ts and src/utils/id.ts in the app, so a
server quote and a phone-side estimate agree.
"""

from __future__ import annotations

import math
import secrets
import string

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
EARTH_RADIUS_KM = 6371
ROAD_FACTOR = 1.28


def create_id(prefix: str) -> str:
    return f"{prefix}_{secrets.token_hex(8)}"


def create_reference() -> str:
    code = "".join(secrets.choice(ALPHABET) for _ in range(4))
    return f"GD-{code}"


def create_trip_code() -> str:
    return str(secrets.randbelow(8900) + 1000)


def payment_reference() -> str:
    return f"PAY-{secrets.randbelow(899999) + 100000}"


def otp_digits(length: int) -> str:
    return "".join(secrets.choice(string.digits) for _ in range(length))


def distance_km(a: dict, b: dict) -> float:
    """Great-circle distance between two {latitude, longitude} dicts."""

    def to_rad(deg: float) -> float:
        return deg * math.pi / 180

    d_lat = to_rad(b["latitude"] - a["latitude"])
    d_lng = to_rad(b["longitude"] - a["longitude"])
    lat1 = to_rad(a["latitude"])
    lat2 = to_rad(b["latitude"])
    h = math.sin(d_lat / 2) ** 2 + math.sin(d_lng / 2) ** 2 * math.cos(lat1) * math.cos(lat2)
    return 2 * EARTH_RADIUS_KM * math.asin(min(1.0, math.sqrt(h)))


def round_1(value: float) -> float:
    """One decimal, half up, like Math.round(x * 10) / 10 in the app."""
    return math.floor(value * 10 + 0.5) / 10


def road_distance_km(a: dict, b: dict) -> float:
    """Rough road distance: the straight line plus the same 28% the app uses."""
    return round_1(distance_km(a, b) * ROAD_FACTOR)


def duration_for_distance(km: float, average_speed_kph: float = 22) -> int:
    minutes = (km / average_speed_kph) * 60 + 2
    return max(3, int(math.floor(minutes + 0.5)))
