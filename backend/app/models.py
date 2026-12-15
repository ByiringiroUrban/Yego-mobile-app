"""Database tables.

Money is stored as whole Rwandan francs. Place and fare snapshots are JSON so a
ride keeps the prices and addresses it was booked with.
"""

from __future__ import annotations

import datetime as dt
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base
from app.timeutil import utcnow

# A ride is live from the moment it is booked until it ends or is cancelled.
ACTIVE_RIDE_STATUSES = ("searching", "arriving", "arrived", "in_progress")
_ACTIVE_RIDE_SQL = text("status IN ('searching', 'arriving', 'arrived', 'in_progress')")

__all__ = [
    "ACTIVE_RIDE_STATUSES",
    "DriverDocument",
    "DriverSession",
    "OtpCode",
    "OtpRequest",
    "Payment",
    "Place",
    "Ride",
    "SavedPlace",
    "User",
    "Vehicle",
    "utcnow",
]

class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    phone: Mapped[str] = mapped_column(String(24), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(16), default="passenger")

    email: Mapped[str | None] = mapped_column(String(160), nullable=True)
    rating: Mapped[float] = mapped_column(Float, default=5.0)
    total_trips: Mapped[int] = mapped_column(Integer, default=0)
    avatar_color: Mapped[str] = mapped_column(String(9), default="#0C6B58")
    member_since: Mapped[str] = mapped_column(String(40), default="")

    languages: Mapped[list[str]] = mapped_column(JSON, default=list)

    # Driver side.
    is_driver: Mapped[bool] = mapped_column(Boolean, default=False)
    verification_status: Mapped[str] = mapped_column(String(16), default="unverified")
    national_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    licence_number: Mapped[str | None] = mapped_column(String(40), nullable=True)
    district: Mapped[str | None] = mapped_column(String(40), nullable=True)
    online: Mapped[bool] = mapped_column(Boolean, default=False)
    auto_accept: Mapped[bool] = mapped_column(Boolean, default=False)
    max_pickup_km: Mapped[float] = mapped_column(Float, default=12.0)
    service_categories: Mapped[list[str]] = mapped_column(JSON, default=list)
    last_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    last_lng: Mapped[float | None] = mapped_column(Float, nullable=True)

    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    # Loaded with every user so a ride can show the driver's vehicle.
    vehicles: Mapped[list["Vehicle"]] = relationship(lazy="selectin")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    category_id: Mapped[str] = mapped_column(String(16))
    make: Mapped[str] = mapped_column(String(40))
    model: Mapped[str] = mapped_column(String(40))
    plate: Mapped[str] = mapped_column(String(20))
    color: Mapped[str] = mapped_column(String(30), default="")
    year: Mapped[int] = mapped_column(Integer, default=2020)


class DriverDocument(Base):
    __tablename__ = "driver_documents"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    doc_type: Mapped[str] = mapped_column(String(30))
    name: Mapped[str] = mapped_column(String(60))
    description: Mapped[str] = mapped_column(String(200), default="")
    status: Mapped[str] = mapped_column(String(16), default="pending")
    expires_on: Mapped[str | None] = mapped_column(String(30), nullable=True)


class Place(Base):
    __tablename__ = "places"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), index=True)
    address: Mapped[str] = mapped_column(String(160), default="")
    area: Mapped[str] = mapped_column(String(60), default="")
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    kind: Mapped[str] = mapped_column(String(20), default="landmark")
    popular: Mapped[bool] = mapped_column(Boolean, default=False)


class SavedPlace(Base):
    __tablename__ = "saved_places"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    label: Mapped[str] = mapped_column(String(60))
    place: Mapped[dict[str, Any]] = mapped_column(JSON)


class OtpCode(Base):
    __tablename__ = "otp_codes"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    phone: Mapped[str] = mapped_column(String(24), index=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    role: Mapped[str] = mapped_column(String(16), default="passenger")
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    expires_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    consumed_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class OtpRequest(Base):
    """One row per login code request, kept to limit repeat requests.

    A new code replaces the previous one for the phone, so `otp_codes` cannot
    show how often a phone asked. This table does.
    """

    __tablename__ = "otp_requests"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    phone: Mapped[str] = mapped_column(String(24), index=True)
    ip: Mapped[str | None] = mapped_column(String(45), nullable=True, index=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class Ride(Base):
    __tablename__ = "rides"
    # One live ride per passenger, enforced by the database itself.
    __table_args__ = (
        Index(
            "uq_rides_active_passenger",
            "passenger_id",
            unique=True,
            postgresql_where=_ACTIVE_RIDE_SQL,
            sqlite_where=_ACTIVE_RIDE_SQL,
        ),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    reference: Mapped[str] = mapped_column(String(12), unique=True, index=True)
    passenger_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    driver_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)

    category_id: Mapped[str] = mapped_column(String(16))
    pickup: Mapped[dict[str, Any]] = mapped_column(JSON)
    destination: Mapped[dict[str, Any]] = mapped_column(JSON)
    distance_km: Mapped[float] = mapped_column(Float)
    duration_min: Mapped[int] = mapped_column(Integer)
    fare: Mapped[dict[str, Any]] = mapped_column(JSON)
    payment_method_id: Mapped[str] = mapped_column(String(16), default="cash")
    trip_code: Mapped[str] = mapped_column(String(8))

    status: Mapped[str] = mapped_column(String(16), default="searching", index=True)
    eta_min: Mapped[int] = mapped_column(Integer, default=0)
    remaining_km: Mapped[float] = mapped_column(Float, default=0)
    cancellation_reason: Mapped[str | None] = mapped_column(String(24), nullable=True)
    rating_stars: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rating_review: Mapped[str | None] = mapped_column(Text, nullable=True)
    rating_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    passenger: Mapped[User] = relationship(foreign_keys=[passenger_id], lazy="selectin")
    driver: Mapped[User | None] = relationship(foreign_keys=[driver_id], lazy="selectin")

    requested_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    accepted_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    arrived_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancelled_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    ride_id: Mapped[str] = mapped_column(
        ForeignKey("rides.id", ondelete="CASCADE"), unique=True, index=True
    )
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    method_id: Mapped[str] = mapped_column(String(16))
    amount: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(16), default="pending")
    reference: Mapped[str] = mapped_column(String(20), unique=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class DriverSession(Base):
    """One row per time the driver went online, used for online hours."""

    __tablename__ = "driver_sessions"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    started_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    ended_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
