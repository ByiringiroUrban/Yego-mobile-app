"""Fare quotes. The app calls this before it shows the confirm button."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app import geo
from app.deps import get_current_user
from app.models import User
from app.pricing import CATEGORIES, estimate_fare
from app.schemas import QuoteIn, QuoteOut

router = APIRouter(tags=["quotes"])


@router.post("/quotes", response_model=QuoteOut)
async def create_quote(payload: QuoteIn, user: User = Depends(get_current_user)) -> QuoteOut:
    if payload.category_id not in CATEGORIES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Unknown vehicle category.")

    pickup = payload.pickup.model_dump()
    destination = payload.destination.model_dump()
    distance = geo.road_distance_km(pickup, destination)
    duration = geo.duration_for_distance(distance)
    fare = estimate_fare(payload.category_id, distance, duration)

    return QuoteOut(
        category_id=payload.category_id,
        distance_km=distance,
        duration_min=duration,
        fare=fare,
    )
