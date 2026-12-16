"""Driver side: go online, see offers, run a trip, read earnings."""

from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app import geo, serializers
from app.db import get_session
from app.deps import get_current_driver
from app.models import ACTIVE_RIDE_STATUSES, DriverDocument, DriverSession, Ride, User, Vehicle
from app.pricing import CATEGORIES
from app.schemas import (
    AvailabilityIn,
    AvailabilityOut,
    DocumentOut,
    DriverProfileIn,
    DriverStateOut,
    EarningsOut,
    EarningsPointOut,
    OkOut,
    OnlineIn,
    RideOfferOut,
    RideOut,
    TripCodeIn,
    TripCodeOut,
    UserOut,
    VehicleOut,
)
from app.timeutil import as_utc, utcnow

router = APIRouter(prefix="/driver", tags=["driver"])

OFFER_VISIBLE_SEC = 30
OFFER_MAX_AGE_MIN = 10


def _position(driver: User) -> dict[str, float] | None:
    if driver.last_lat is None or driver.last_lng is None:
        return None
    return {"latitude": driver.last_lat, "longitude": driver.last_lng}


def _can_take(driver: User, ride: Ride) -> bool:
    """Is this ride in the driver's categories and pickup radius?"""
    if ride.category_id not in (driver.service_categories or list(CATEGORIES)):
        return False
    position = _position(driver)
    if position is None:
        return True
    return geo.distance_km(position, ride.pickup) <= driver.max_pickup_km


async def _vehicle(session: AsyncSession, driver: User) -> Vehicle | None:
    return (
        await session.execute(select(Vehicle).where(Vehicle.user_id == driver.id).limit(1))
    ).scalar_one_or_none()


async def _documents(session: AsyncSession, driver: User) -> list[DriverDocument]:
    return list(
        (await session.execute(select(DriverDocument).where(DriverDocument.user_id == driver.id))).scalars().all()
    )


def _period_start(period: str) -> dt.datetime:
    now = utcnow()
    if period == "week":
        return now - dt.timedelta(days=7)
    if period == "month":
        return now - dt.timedelta(days=30)
    return now.replace(hour=0, minute=0, second=0, microsecond=0)


def _earnings_series(period: str, rides: list[Ride], now: dt.datetime) -> list[EarningsPointOut]:
    """Gross fares grouped for the activity chart: by 3 hours, by day, or by week."""
    if period == "week":
        labels = [(now - dt.timedelta(days=6 - i)).strftime("%a") for i in range(7)]
        buckets = [0] * 7
        counts = [0] * 7
        for ride in rides:
            day = as_utc(ride.completed_at).date()
            index = 6 - (now.date() - day).days
            if 0 <= index < 7:
                buckets[index] += int(ride.fare.get("total", 0))
                counts[index] += 1
    elif period == "month":
        labels = [f"W{i + 1}" for i in range(5)]
        buckets = [0] * 5
        counts = [0] * 5
        for ride in rides:
            day = as_utc(ride.completed_at).date()
            age = (now.date() - day).days
            index = 4 - min(4, max(0, age // 6))
            buckets[index] += int(ride.fare.get("total", 0))
            counts[index] += 1
    else:
        labels = [f"{hour:02d}h" for hour in range(0, 24, 3)]
        buckets = [0] * 8
        counts = [0] * 8
        for ride in rides:
            index = as_utc(ride.completed_at).hour // 3
            buckets[index] += int(ride.fare.get("total", 0))
            counts[index] += 1

    return [
        EarningsPointOut(label=labels[i], amount=buckets[i], trips=counts[i]) for i in range(len(labels))
    ]


async def _earnings(session: AsyncSession, driver: User, period: str) -> EarningsOut:
    start = _period_start(period)
    rides = (
        await session.execute(
            select(Ride).where(
                Ride.driver_id == driver.id,
                Ride.status == "completed",
                Ride.completed_at.is_not(None),
                Ride.completed_at >= start,
            )
        )
    ).scalars().all()

    gross = sum(int(ride.fare.get("total", 0)) for ride in rides)
    commission = sum(int(ride.fare.get("commission", 0)) for ride in rides)
    distance = round(sum(ride.distance_km for ride in rides), 1)

    sessions = (
        await session.execute(
            select(DriverSession).where(
                DriverSession.user_id == driver.id,
                (DriverSession.ended_at.is_(None)) | (DriverSession.ended_at >= start),
            )
        )
    ).scalars().all()

    now = utcnow()
    hours = 0.0
    for entry in sessions:
        started = max(as_utc(entry.started_at), start)
        ended = as_utc(entry.ended_at) if entry.ended_at else now
        hours += max(0.0, (ended - started).total_seconds()) / 3600

    return EarningsOut(
        period=period,
        gross=gross,
        commission=commission,
        net=gross - commission,
        trips=len(rides),
        distance_km=distance,
        online_hours=round(hours, 1),
        change_pct=0.0,
        series=_earnings_series(period, rides, now),
    )


@router.get("/state", response_model=DriverStateOut)
async def driver_state(
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> DriverStateOut:
    vehicle = await _vehicle(session, driver)
    documents = await _documents(session, driver)
    today = await _earnings(session, driver, "today")

    return DriverStateOut(
        online=driver.online,
        availability=AvailabilityOut(
            auto_accept=driver.auto_accept,
            categories=driver.service_categories or list(CATEGORIES),
            max_pickup_km=driver.max_pickup_km,
        ),
        position=_position(driver),
        vehicle=None if vehicle is None else VehicleOut.model_validate(vehicle),
        documents=[DocumentOut.model_validate(doc) for doc in documents],
        verification_status=driver.verification_status,
        today=today,
    )


@router.post("/online", response_model=DriverStateOut)
async def set_online(
    payload: OnlineIn,
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> DriverStateOut:
    if payload.latitude is not None and payload.longitude is not None:
        driver.last_lat = payload.latitude
        driver.last_lng = payload.longitude

    if payload.online and not driver.online:
        session.add(DriverSession(id=geo.create_id("dsess"), user_id=driver.id))
    if not payload.online and driver.online:
        open_session = (
            await session.execute(
                select(DriverSession)
                .where(DriverSession.user_id == driver.id, DriverSession.ended_at.is_(None))
                .order_by(DriverSession.started_at.desc())
                .limit(1)
            )
        ).scalar_one_or_none()
        if open_session is not None:
            open_session.ended_at = utcnow()

    driver.online = payload.online
    await session.commit()
    return await driver_state(driver=driver, session=session)


@router.patch("/availability", response_model=AvailabilityOut)
async def set_availability(
    payload: AvailabilityIn,
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> AvailabilityOut:
    if payload.auto_accept is not None:
        driver.auto_accept = payload.auto_accept
    if payload.categories is not None:
        unknown = [item for item in payload.categories if item not in CATEGORIES]
        if unknown:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Unknown vehicle category.")
        driver.service_categories = payload.categories
    if payload.max_pickup_km is not None:
        if payload.max_pickup_km <= 0 or payload.max_pickup_km > 60:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Pickup radius must be 1 to 60 km.")
        driver.max_pickup_km = payload.max_pickup_km

    await session.commit()
    return AvailabilityOut(
        auto_accept=driver.auto_accept,
        categories=driver.service_categories or list(CATEGORIES),
        max_pickup_km=driver.max_pickup_km,
    )


@router.get("/profile", response_model=UserOut)
async def driver_profile(driver: User = Depends(get_current_driver)) -> UserOut:
    return UserOut(**serializers.user_out(driver))


@router.patch("/profile", response_model=UserOut)
async def update_driver_profile(
    payload: DriverProfileIn,
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> UserOut:
    if payload.full_name is not None:
        driver.full_name = payload.full_name.strip() or driver.full_name
    if payload.email is not None:
        driver.email = payload.email.strip() or None
    if payload.national_id is not None:
        driver.national_id = payload.national_id.strip()
    if payload.licence_number is not None:
        driver.licence_number = payload.licence_number.strip()
    if payload.district is not None:
        driver.district = payload.district.strip()
    if payload.category_id is not None:
        if payload.category_id not in CATEGORIES:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Unknown vehicle category.")

    vehicle = await _vehicle(session, driver)
    if payload.vehicle_make or payload.vehicle_model or payload.vehicle_plate:
        if vehicle is None:
            vehicle = Vehicle(
                id=geo.create_id("veh"),
                user_id=driver.id,
                category_id=payload.category_id or "economy",
                make=payload.vehicle_make or "",
                model=payload.vehicle_model or "",
                plate=(payload.vehicle_plate or "").upper(),
                color=payload.vehicle_color or "",
                year=payload.vehicle_year or 2020,
            )
            session.add(vehicle)
        else:
            if payload.vehicle_make:
                vehicle.make = payload.vehicle_make
            if payload.vehicle_model:
                vehicle.model = payload.vehicle_model
            if payload.vehicle_plate:
                vehicle.plate = payload.vehicle_plate.upper()
            if payload.vehicle_color:
                vehicle.color = payload.vehicle_color
            if payload.vehicle_year:
                vehicle.year = payload.vehicle_year
            if payload.category_id:
                vehicle.category_id = payload.category_id

    if driver.verification_status == "unverified":
        driver.verification_status = "pending"

    await session.commit()
    return UserOut(**serializers.user_out(driver))


@router.get("/offers", response_model=list[RideOfferOut])
async def list_offers(
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> list[RideOfferOut]:
    """Searching rides this driver may take right now."""
    if not driver.online:
        return []

    cutoff = utcnow() - dt.timedelta(minutes=OFFER_MAX_AGE_MIN)
    rides = (
        await session.execute(
            select(Ride)
            .where(Ride.status == "searching", Ride.requested_at >= cutoff)
            .order_by(Ride.requested_at.asc())
            .limit(10)
        )
    ).scalars().all()

    return [
        RideOfferOut(**serializers.offer_out(ride, driver, OFFER_VISIBLE_SEC))
        for ride in rides
        if _can_take(driver, ride)
    ]


@router.post("/rides/{ride_id}/accept", response_model=RideOut)
async def accept_ride(
    ride_id: str,
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> RideOut:
    ride = await session.get(Ride, ride_id)
    if ride is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ride not found.")
    if not driver.online:
        raise HTTPException(status.HTTP_409_CONFLICT, "Go online before you take a ride.")
    if ride.status != "searching":
        raise HTTPException(status.HTTP_409_CONFLICT, "Another driver took this ride.")
    if not _can_take(driver, ride):
        raise HTTPException(status.HTTP_409_CONFLICT, "This ride is outside your area or categories.")

    busy = (
        await session.execute(
            select(Ride.id)
            .where(Ride.driver_id == driver.id, Ride.status.in_(ACTIVE_RIDE_STATUSES))
            .limit(1)
        )
    ).scalar_one_or_none()
    if busy is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Finish your current trip first.")

    position = _position(driver)
    pickup_distance = 0.0 if position is None else geo.distance_km(position, ride.pickup)

    # One statement, so two drivers cannot both take the ride.
    taken = await session.execute(
        update(Ride)
        .where(Ride.id == ride.id, Ride.status == "searching")
        .values(
            driver_id=driver.id,
            status="arriving",
            accepted_at=utcnow(),
            eta_min=max(2, geo.duration_for_distance(pickup_distance, 18)),
        )
    )
    if taken.rowcount != 1:
        await session.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Another driver took this ride.")

    await session.commit()
    await session.refresh(ride)

    return RideOut(**serializers.ride_out(ride, viewer_role="driver"))


@router.post("/rides/{ride_id}/decline", response_model=OkOut)
async def decline_ride(ride_id: str, driver: User = Depends(get_current_driver)) -> OkOut:
    """The ride stays open for other drivers."""
    return OkOut()


@router.post("/rides/{ride_id}/arrived", response_model=RideOut)
async def arrive_at_pickup(
    ride_id: str,
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> RideOut:
    ride = await session.get(Ride, ride_id)
    if ride is None or ride.driver_id != driver.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ride not found.")
    if ride.status != "arriving":
        raise HTTPException(status.HTTP_409_CONFLICT, "This ride is not on the way to pickup.")

    ride.status = "arrived"
    ride.arrived_at = utcnow()
    ride.eta_min = 0
    await session.commit()
    await session.refresh(ride)

    return RideOut(**serializers.ride_out(ride, viewer_role="driver"))


@router.post("/rides/{ride_id}/verify", response_model=TripCodeOut)
async def verify_trip_code(
    ride_id: str,
    payload: TripCodeIn,
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> TripCodeOut:
    ride = await session.get(Ride, ride_id)
    if ride is None or ride.driver_id != driver.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ride not found.")
    if ride.status not in ("arrived", "in_progress"):
        raise HTTPException(status.HTTP_409_CONFLICT, "Reach the pickup point before you check the code.")

    code = "".join(ch for ch in payload.code if ch.isdigit())
    if len(code) != 4:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Enter the 4-digit trip code.")
    if code != ride.trip_code:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That code does not match this trip.")

    if ride.status == "arrived":
        ride.status = "in_progress"
        ride.started_at = utcnow()
        ride.remaining_km = ride.distance_km
        ride.eta_min = ride.duration_min
        await session.commit()
        await session.refresh(ride)

    return TripCodeOut(ok=True, ride=RideOut(**serializers.ride_out(ride, viewer_role="driver")))


@router.post("/rides/{ride_id}/complete", response_model=RideOut)
async def complete_ride(
    ride_id: str,
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> RideOut:
    ride = await session.get(Ride, ride_id)
    if ride is None or ride.driver_id != driver.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ride not found.")
    if ride.status != "in_progress":
        raise HTTPException(status.HTTP_409_CONFLICT, "Start the trip before you end it.")

    ride.status = "completed"
    ride.completed_at = utcnow()
    ride.remaining_km = 0
    ride.eta_min = 0

    driver.total_trips = (driver.total_trips or 0) + 1
    passenger = await session.get(User, ride.passenger_id)
    if passenger is not None:
        passenger.total_trips = (passenger.total_trips or 0) + 1

    await session.commit()
    await session.refresh(ride)
    return RideOut(**serializers.ride_out(ride, viewer_role="driver"))


@router.get("/rides/active", response_model=RideOut | None)
async def driver_active_ride(
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
):
    ride = (
        await session.execute(
            select(Ride)
            .where(
                Ride.driver_id == driver.id,
                Ride.status.in_(ACTIVE_RIDE_STATUSES),
            )
            .order_by(Ride.accepted_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    if ride is None:
        return None
    return RideOut(**serializers.ride_out(ride, viewer_role="driver"))


@router.get("/trips", response_model=list[RideOut])
async def driver_trips(
    limit: int = Query(30, ge=1, le=100),
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> list[RideOut]:
    rides = (
        await session.execute(
            select(Ride)
            .where(Ride.driver_id == driver.id, Ride.status.in_(("completed", "cancelled")))
            .order_by(Ride.requested_at.desc())
            .limit(limit)
        )
    ).scalars().all()
    return [RideOut(**serializers.ride_out(ride, viewer_role="driver")) for ride in rides]


@router.get("/earnings", response_model=EarningsOut)
async def driver_earnings(
    period: str = Query("today", pattern="^(today|week|month)$"),
    driver: User = Depends(get_current_driver),
    session: AsyncSession = Depends(get_session),
) -> EarningsOut:
    return await _earnings(session, driver, period)
