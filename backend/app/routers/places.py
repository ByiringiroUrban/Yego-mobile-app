"""Place search and vehicle categories."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import serializers
from app.db import get_session
from app.models import Place
from app.pricing import CATEGORIES
from app.schemas import PlaceOut

router = APIRouter(tags=["places"])


@router.get("/places", response_model=list[PlaceOut])
async def search_places(
    q: str = Query("", max_length=80),
    limit: int = Query(8, ge=1, le=30),
    session: AsyncSession = Depends(get_session),
) -> list[PlaceOut]:
    stmt = select(Place)
    term = q.strip()
    if term:
        pattern = f"%{term}%"
        stmt = stmt.where(
            or_(Place.name.ilike(pattern), Place.area.ilike(pattern), Place.address.ilike(pattern))
        )
    stmt = stmt.order_by(Place.popular.desc(), Place.name.asc()).limit(limit)
    places = (await session.execute(stmt)).scalars().all()
    return [PlaceOut.model_validate(place) for place in places]


@router.get("/places/popular", response_model=list[PlaceOut])
async def popular_places(
    limit: int = Query(6, ge=1, le=20), session: AsyncSession = Depends(get_session)
) -> list[PlaceOut]:
    places = (
        await session.execute(select(Place).where(Place.popular.is_(True)).limit(limit))
    ).scalars().all()
    return [PlaceOut.model_validate(place) for place in places]


@router.get("/categories")
async def list_categories() -> list[dict]:
    return [serializers.category_out(category_id) for category_id in CATEGORIES]
