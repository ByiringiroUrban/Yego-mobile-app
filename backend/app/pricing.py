"""Fare quotes. The single place where a price is calculated."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from app.config import settings


def round_fare(amount: float) -> int:
    return int(round(amount / 50.0) * 50)


@dataclass(frozen=True)
class CategoryRule:
    name: str
    base_fare: float
    per_km: float
    per_min: float
    minimum_fare: float
    booking_fee: float


CATEGORIES: dict[str, CategoryRule] = {
    "moto": CategoryRule("Moto", 400, 230, 25, 700, 100),
    "economy": CategoryRule("Economy", 1000, 420, 55, 1500, 200),
    "comfort": CategoryRule("Comfort", 1500, 620, 75, 2200, 300),
    "premium": CategoryRule("Premium", 2500, 900, 110, 3500, 500),
}

CURRENCY = "RWF"


def estimate_fare(
    category_id: str,
    distance: float,
    duration: int,
    *,
    discount: float = 0,
    surge: float = 1,
    surge_label: str | None = None,
) -> dict[str, Any]:
    if category_id not in CATEGORIES:
        raise KeyError(category_id)

    rule = CATEGORIES[category_id]
    base = rule.base_fare
    distance_amount = rule.per_km * max(distance, 0)
    time_amount = rule.per_min * max(duration, 0)
    surge_amount = (base + distance_amount + time_amount) * (surge - 1)

    # Round the parts first, then add them, so the receipt always adds up.
    parts = round_fare(base) + round_fare(distance_amount) + round_fare(time_amount) + round_fare(surge_amount)
    total = max(parts + int(rule.booking_fee) - round_fare(discount), int(rule.minimum_fare))
    total = round_fare(total)
    commission = round(total * settings.commission_rate)

    return {
        "base": round_fare(base),
        "distance": round_fare(distance_amount),
        "time": round_fare(time_amount),
        "booking": int(rule.booking_fee),
        "surge": round_fare(surge_amount),
        "surgeLabel": (surge_label or "High demand") if surge_amount > 0 else None,
        "discount": round_fare(discount),
        "total": total,
        "commission": commission,
        "driverEarnings": total - commission,
        "currency": CURRENCY,
    }
