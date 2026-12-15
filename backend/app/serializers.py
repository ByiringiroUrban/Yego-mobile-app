"""Turn database rows into the JSON shapes the app expects."""

from __future__ import annotations

import datetime as dt
from typing import Any

from app import geo
from app.models import Payment, Ride, User
from app.pricing import CATEGORIES
from app.timeutil import as_utc, utcnow


def iso(value: dt.datetime | None) -> str | None:
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=dt.timezone.utc)
    return value.astimezone(dt.timezone.utc).isoformat().replace("+00:00", "Z")


def initials_of(name: str) -> str:
    parts = [part for part in name.split() if part]
    if not parts:
        return "GD"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def _coords(place: dict[str, Any]) -> dict[str, float]:
    return {"latitude": place["latitude"], "longitude": place["longitude"]}


def _place(raw: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": raw.get("id") or geo.create_id("place"),
        "name": raw.get("name", ""),
        "address": raw.get("address", ""),
        "area": raw.get("area", ""),
        "latitude": raw["latitude"],
        "longitude": raw["longitude"],
        "kind": raw.get("kind", "landmark"),
    }


def _progress(ride: Ride) -> float:
    if ride.status in {"completed", "arrived"}:
        return 1.0
    if ride.status == "in_progress" and ride.started_at:
        elapsed = (utcnow() - as_utc(ride.started_at)).total_seconds()
        planned = max(ride.duration_min * 60, 1)
        return round(min(1.0, elapsed / planned), 3)
    if ride.status == "arriving" and ride.accepted_at:
        elapsed = (utcnow() - as_utc(ride.accepted_at)).total_seconds()
        return round(min(1.0, elapsed / 120), 3)
    return 0.0


def ride_out(ride: Ride, *, viewer_role: str = "passenger") -> dict[str, Any]:
    passenger = ride.passenger
    fare = ride.fare
    rating = None
    if ride.rating_stars:
        rating = {
            "stars": ride.rating_stars,
            "review": ride.rating_review,
            "createdAt": iso(ride.rating_at) or "",
        }

    driver_payload = None
    if ride.driver is not None:
        driver = ride.driver
        vehicles = getattr(driver, "vehicles", None) or []
        vehicle = vehicles[0] if vehicles else None
        driver_payload = {
            "id": driver.id,
            "fullName": driver.full_name,
            "initials": initials_of(driver.full_name),
            "rating": driver.rating,
            "totalTrips": driver.total_trips,
            "phone": driver.phone,
            "avatarColor": driver.avatar_color,
            "vehicle": None
            if vehicle is None
            else {
                "id": vehicle.id,
                "categoryId": vehicle.category_id,
                "make": vehicle.make,
                "model": vehicle.model,
                "plate": vehicle.plate,
                "color": vehicle.color,
                "year": vehicle.year,
            },
        }

    payload: dict[str, Any] = {
        "id": ride.id,
        "reference": ride.reference,
        "passengerId": ride.passenger_id,
        "passengerName": passenger.full_name if passenger else "",
        "passengerInitials": initials_of(passenger.full_name) if passenger else "GD",
        "passengerRating": passenger.rating if passenger else 5.0,
        "driverId": ride.driver_id,
        "driver": driver_payload,
        "categoryId": ride.category_id,
        "pickup": _place(ride.pickup),
        "destination": _place(ride.destination),
        "distanceKm": ride.distance_km,
        "durationMin": ride.duration_min,
        "status": ride.status,
        "fare": fare,
        "paymentMethodId": ride.payment_method_id,
        "tripCode": ride.trip_code if viewer_role == "passenger" else "",
        "requestedAt": iso(ride.requested_at),
        "acceptedAt": iso(ride.accepted_at),
        "arrivedAt": iso(ride.arrived_at),
        "startedAt": iso(ride.started_at),
        "completedAt": iso(ride.completed_at),
        "cancelledAt": iso(ride.cancelled_at),
        "cancellationReason": ride.cancellation_reason,
        "progress": _progress(ride),
        "driverPosition": _coords(ride.pickup),
        "etaMin": ride.eta_min,
        "remainingKm": ride.remaining_km,
        "driverEarnings": fare.get("driverEarnings", 0),
        "rating": rating,
        "simulated": False,
    }

    if ride.driver and ride.driver.last_lat is not None and ride.driver.last_lng is not None:
        payload["driverPosition"] = {"latitude": ride.driver.last_lat, "longitude": ride.driver.last_lng}

    return payload


def offer_out(ride: Ride, driver: User, window_sec: int) -> dict[str, Any]:
    driver_position = {"latitude": driver.last_lat or 0, "longitude": driver.last_lng or 0}
    distance_to_pickup = geo.distance_km(driver_position, ride.pickup)
    now = utcnow()
    return {
        "id": ride.id,
        "passengerName": ride.passenger.full_name if ride.passenger else "",
        "passengerInitials": initials_of(ride.passenger.full_name) if ride.passenger else "GD",
        "passengerRating": ride.passenger.rating if ride.passenger else 5.0,
        "pickup": _place(ride.pickup),
        "destination": _place(ride.destination),
        "categoryId": ride.category_id,
        "distanceKm": ride.distance_km,
        "durationMin": ride.duration_min,
        "fare": ride.fare.get("driverEarnings", ride.fare.get("total", 0)),
        "distanceToPickupKm": geo.round_1(distance_to_pickup),
        "etaToPickupMin": max(1, geo.duration_for_distance(distance_to_pickup, 18)),
        "expiresAt": int((now.timestamp() + window_sec) * 1000),
        "expiresInSec": window_sec,
    }


def payment_out(payment: Payment) -> dict[str, Any]:
    return {
        "id": payment.id,
        "rideId": payment.ride_id,
        "methodId": payment.method_id,
        "amount": payment.amount,
        "status": payment.status,
        "reference": payment.reference,
        "createdAt": iso(payment.created_at),
    }


def user_out(user: User) -> dict[str, Any]:
    return {
        "id": user.id,
        "phone": user.phone,
        "fullName": user.full_name,
        "role": user.role,
        "email": user.email,
        "rating": user.rating,
        "totalTrips": user.total_trips,
        "avatarColor": user.avatar_color,
        "memberSince": user.member_since,
        "verificationStatus": user.verification_status,
        "isDriver": user.is_driver,
        "nationalId": user.national_id,
        "licenceNumber": user.licence_number,
        "district": user.district,
        "languages": user.languages or [],
    }


def category_out(category_id: str) -> dict[str, Any]:
    """Category rows are static config, so they are returned from pricing."""
    meta = {
        "moto": {"tagline": "Beat the traffic", "capacity": 1, "pickupEta": 3, "example": "Honda CG 125", "accent": "#DE9416"},
        "economy": {"tagline": "Everyday value", "capacity": 4, "pickupEta": 5, "example": "Toyota Aqua", "accent": "#0C6B58"},
        "comfort": {"tagline": "More room to relax", "capacity": 4, "pickupEta": 6, "example": "Toyota RAV4", "accent": "#2F6FE0"},
        "premium": {"tagline": "Arrive in style", "capacity": 4, "pickupEta": 8, "example": "Mercedes E-Class", "accent": "#6D45D9"},
    }[category_id]
    return {"id": category_id, "name": CATEGORIES[category_id].name, **meta}
