"""Place search and vehicle categories."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import geo, serializers
from app.db import get_session
from app.deps import get_current_user
from app.models import Place, SavedPlace, User
from app.pricing import CATEGORIES
from app.schemas import OkOut, PlaceOut, SavedPlaceIn, SavedPlaceOut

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


# --- saved places for the signed-in passenger ---------------------------------


def _saved_place_out(row: SavedPlace) -> SavedPlaceOut:
    snapshot = dict(row.place or {})
    snapshot.setdefault("id", row.id)
    return SavedPlaceOut(id=row.id, label=row.label, place=PlaceOut(**snapshot))


@router.get("/saved-places", response_model=list[SavedPlaceOut])
async def list_saved_places(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[SavedPlaceOut]:
    rows = (
        await session.execute(
            select(SavedPlace).where(SavedPlace.user_id == user.id).order_by(SavedPlace.label.asc())
        )
    ).scalars().all()
    return [_saved_place_out(row) for row in rows]


@router.post("/saved-places", response_model=SavedPlaceOut, status_code=status.HTTP_201_CREATED)
async def add_saved_place(
    payload: SavedPlaceIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> SavedPlaceOut:
    label = payload.label.strip()
    if len(label) < 2:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Give this place a short label.")
    if len(label) > 60:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Keep the label under 60 characters.")

    snapshot = payload.place.model_dump()
    snapshot["id"] = snapshot.get("id") or geo.create_id("place")
    row = SavedPlace(id=geo.create_id("saved"), user_id=user.id, label=label, place=snapshot)
    session.add(row)
    await session.commit()
    return _saved_place_out(row)


@router.delete("/saved-places/{saved_id}", response_model=OkOut)
async def remove_saved_place(
    saved_id: str,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OkOut:
    row = await session.get(SavedPlace, saved_id)
    if row is None or row.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Saved place not found.")
    await session.delete(row)
    await session.commit()
    return OkOut()
