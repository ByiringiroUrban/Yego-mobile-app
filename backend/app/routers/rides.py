"""Passenger ride booking, history, cancel, rating and payment."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app import geo, serializers
from app.db import get_session
from app.deps import get_current_user
from app.models import ACTIVE_RIDE_STATUSES, Payment, Ride, User
from app.pricing import CATEGORIES, estimate_fare
from app.schemas import (
    CancelRideIn,
    CreateRideIn,
    PaymentOut,
    PayIn,
    RatingIn,
    RideOut,
)
from app.timeutil import utcnow

router = APIRouter(tags=["rides"])

CANCELLABLE_STATUSES = ("searching", "arriving", "arrived")
PAYMENT_METHODS = ("cash", "mtn_momo", "airtel_money")
CANCEL_REASONS = ("waited_too_long", "changed_plans", "wrong_location", "driver_asked", "other")


async def load_ride(session: AsyncSession, ride_id: str) -> Ride:
    ride = await session.get(Ride, ride_id)
    if ride is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ride not found.")
    return ride


def assert_party(ride: Ride, user: User) -> None:
    if user.id not in {ride.passenger_id, ride.driver_id}:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This ride belongs to another account.")


@router.post("/rides", response_model=RideOut, status_code=status.HTTP_201_CREATED)
async def create_ride(
    payload: CreateRideIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> RideOut:
    if payload.category_id not in CATEGORIES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Unknown vehicle category.")
    if payload.payment_method_id not in PAYMENT_METHODS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Unknown payment method.")

    active = (
        await session.execute(
            select(Ride).where(Ride.passenger_id == user.id, Ride.status.in_(ACTIVE_RIDE_STATUSES)).limit(1)
        )
    ).scalar_one_or_none()
    if active is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "You already have a ride in progress.")

    pickup = payload.pickup.model_dump()
    destination = payload.destination.model_dump()
    distance = geo.road_distance_km(pickup, destination)
    duration = geo.duration_for_distance(distance)
    fare = estimate_fare(payload.category_id, distance, duration)

    ride = Ride(
        id=geo.create_id("ride"),
        reference=geo.create_reference(),
        passenger_id=user.id,
        category_id=payload.category_id,
        pickup=pickup,
        destination=destination,
        distance_km=distance,
        duration_min=duration,
        fare=fare,
        payment_method_id=payload.payment_method_id,
        trip_code=geo.create_trip_code(),
        status="searching",
        eta_min=duration,
        remaining_km=distance,
    )
    session.add(ride)
    try:
        await session.commit()
    except IntegrityError:
        # The partial unique index caught a second live ride (a double tap).
        await session.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "You already have a ride in progress.")
    await session.refresh(ride)

    return RideOut(**serializers.ride_out(ride, viewer_role="passenger"))


@router.get("/rides/active", response_model=RideOut | None)
async def active_ride(user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    ride = (
        await session.execute(
            select(Ride)
            .where(
                Ride.passenger_id == user.id,
                Ride.status.in_(ACTIVE_RIDE_STATUSES),
            )
            .order_by(Ride.requested_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    if ride is None:
        return None
    return RideOut(**serializers.ride_out(ride, viewer_role="passenger"))


@router.get("/rides", response_model=list[RideOut])
async def list_rides(
    limit: int = Query(30, ge=1, le=100),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[RideOut]:
    rides = (
        await session.execute(
            select(Ride).where(Ride.passenger_id == user.id).order_by(Ride.requested_at.desc()).limit(limit)
        )
    ).scalars().all()
    return [RideOut(**serializers.ride_out(ride, viewer_role="passenger")) for ride in rides]


@router.get("/rides/{ride_id}", response_model=RideOut)
async def read_ride(
    ride_id: str,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> RideOut:
    ride = await load_ride(session, ride_id)
    assert_party(ride, user)
    viewer = "passenger" if user.id == ride.passenger_id else "driver"
    return RideOut(**serializers.ride_out(ride, viewer_role=viewer))


@router.post("/rides/{ride_id}/cancel", response_model=RideOut)
async def cancel_ride(
    ride_id: str,
    payload: CancelRideIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> RideOut:
    ride = await load_ride(session, ride_id)
    # The passenger cancels at any time before the trip starts; the assigned
    # driver can also drop it (the app asks for that on the pickup screen).
    if user.id not in {ride.passenger_id, ride.driver_id}:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the two people on this ride can cancel it.")
    if ride.status not in CANCELLABLE_STATUSES:
        raise HTTPException(status.HTTP_409_CONFLICT, "This ride can no longer be cancelled.")

    ride.status = "cancelled"
    ride.cancelled_at = utcnow()
    ride.cancellation_reason = payload.reason if payload.reason in CANCEL_REASONS else "other"
    await session.commit()
    await session.refresh(ride)

    viewer = "passenger" if user.id == ride.passenger_id else "driver"
    return RideOut(**serializers.ride_out(ride, viewer_role=viewer))


@router.post("/rides/{ride_id}/rate", response_model=RideOut)
async def rate_ride(
    ride_id: str,
    payload: RatingIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> RideOut:
    ride = await load_ride(session, ride_id)
    if user.id != ride.passenger_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the passenger can rate this ride.")
    if ride.status != "completed":
        raise HTTPException(status.HTTP_409_CONFLICT, "Finish the trip before you rate it.")

    ride.rating_stars = payload.stars
    ride.rating_review = (payload.review or "").strip() or None
    ride.rating_at = utcnow()
    await session.commit()

    if ride.driver_id:
        average = (
            await session.execute(
                select(func.avg(Ride.rating_stars)).where(
                    Ride.driver_id == ride.driver_id, Ride.rating_stars.is_not(None)
                )
            )
        ).scalar()
        if average is not None:
            driver = await session.get(User, ride.driver_id)
            if driver is not None:
                driver.rating = round(float(average), 2)
                await session.commit()

    await session.refresh(ride)
    return RideOut(**serializers.ride_out(ride, viewer_role="passenger"))


@router.post("/rides/{ride_id}/pay", response_model=PaymentOut)
async def pay_ride(
    ride_id: str,
    payload: PayIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> PaymentOut:
    ride = await load_ride(session, ride_id)
    if user.id != ride.passenger_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the passenger can pay this ride.")
    if ride.status != "completed":
        raise HTTPException(status.HTTP_409_CONFLICT, "You can pay a ride after it ends.")
    if payload.method_id not in PAYMENT_METHODS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Unknown payment method.")

    record = (
        await session.execute(select(Payment).where(Payment.ride_id == ride.id).limit(1))
    ).scalar_one_or_none()

    if record is None:
        record = Payment(
            id=geo.create_id("pay"),
            ride_id=ride.id,
            user_id=user.id,
            method_id=payload.method_id,
            amount=int(ride.fare.get("total", 0)),
            status="paid",
            reference=geo.payment_reference(),
        )
        session.add(record)
    else:
        record.method_id = payload.method_id
        record.status = "paid"

    ride.payment_method_id = payload.method_id
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "This ride is already paid.")
    await session.refresh(record)

    return PaymentOut(**serializers.payment_out(record))


@router.get("/payments", response_model=list[PaymentOut])
async def list_payments(
    limit: int = Query(30, ge=1, le=100),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[PaymentOut]:
    payments = (
        await session.execute(
            select(Payment).where(Payment.user_id == user.id).order_by(Payment.created_at.desc()).limit(limit)
        )
    ).scalars().all()
    return [PaymentOut(**serializers.payment_out(payment)) for payment in payments]
