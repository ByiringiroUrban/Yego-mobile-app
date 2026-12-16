"""Request and response models. JSON uses camelCase to match the app types."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class Coordinates(CamelModel):
    latitude: float
    longitude: float


class PlaceIn(CamelModel):
    id: str | None = None
    name: str
    address: str = ""
    area: str = ""
    latitude: float
    longitude: float
    kind: str = "landmark"


class PlaceOut(PlaceIn):
    id: str


class SavedPlaceIn(CamelModel):
    label: str
    place: PlaceIn


class SavedPlaceOut(CamelModel):
    id: str
    label: str
    place: PlaceOut


class FareOut(CamelModel):
    base: int
    distance: int
    time: int
    booking: int
    surge_label: str | None = None
    surge: int
    discount: int
    total: int
    commission: int
    driver_earnings: int
    currency: str


class RatingIn(CamelModel):
    stars: int = Field(ge=1, le=5)
    review: str | None = None


class RatingOut(CamelModel):
    stars: int
    review: str | None = None
    created_at: str


class VehicleOut(CamelModel):
    id: str
    category_id: str
    make: str
    model: str
    plate: str
    color: str
    year: int


class RideDriverOut(CamelModel):
    id: str
    full_name: str
    initials: str
    rating: float
    total_trips: int
    phone: str
    avatar_color: str
    vehicle: VehicleOut | None = None


class RideOut(CamelModel):
    id: str
    reference: str
    passenger_id: str
    passenger_name: str
    passenger_initials: str
    passenger_rating: float
    driver_id: str | None = None
    driver: RideDriverOut | None = None
    category_id: str
    pickup: PlaceOut
    destination: PlaceOut
    distance_km: float
    duration_min: int
    status: str
    fare: FareOut
    payment_method_id: str
    trip_code: str = ""
    requested_at: str
    accepted_at: str | None = None
    arrived_at: str | None = None
    started_at: str | None = None
    completed_at: str | None = None
    cancelled_at: str | None = None
    cancellation_reason: str | None = None
    progress: float = 0
    driver_position: Coordinates
    pickup_origin: Coordinates | None = None
    eta_min: int = 0
    remaining_km: float = 0
    driver_earnings: int = 0
    rating: RatingOut | None = None
    simulated: bool = False


class RideOfferOut(CamelModel):
    id: str
    passenger_name: str
    passenger_initials: str
    passenger_rating: float
    pickup: PlaceOut
    destination: PlaceOut
    category_id: str
    distance_km: float
    duration_min: int
    fare: int
    distance_to_pickup_km: float
    eta_to_pickup_min: int
    expires_at: int
    expires_in_sec: int


# --- auth ---------------------------------------------------------------


class RequestOtpIn(CamelModel):
    phone: str
    role: str = "passenger"


class RequestOtpOut(CamelModel):
    ok: bool
    expires_in_sec: int
    sms_sent: bool
    dev_code: str | None = None


class VerifyOtpIn(CamelModel):
    phone: str
    code: str


class UserOut(CamelModel):
    id: str
    phone: str
    full_name: str
    role: str
    email: str | None = None
    rating: float
    total_trips: int
    avatar_color: str
    member_since: str
    verification_status: str = "unverified"
    is_driver: bool = False
    national_id: str | None = None
    licence_number: str | None = None
    district: str | None = None
    languages: list[str] = []


class AuthOut(CamelModel):
    token: str
    expires_at: str
    user: UserOut


class UpdateMeIn(CamelModel):
    full_name: str | None = None
    email: str | None = None
    languages: list[str] | None = None


# --- places and quotes --------------------------------------------------


class QuoteIn(CamelModel):
    category_id: str
    pickup: PlaceIn
    destination: PlaceIn


class QuoteOut(CamelModel):
    category_id: str
    distance_km: float
    duration_min: int
    fare: FareOut


# --- rides --------------------------------------------------------------


class CreateRideIn(CamelModel):
    category_id: str
    payment_method_id: str = "cash"
    pickup: PlaceIn
    destination: PlaceIn


class CancelRideIn(CamelModel):
    reason: str = "changed_plans"


class TripCodeIn(CamelModel):
    code: str


class TripCodeOut(CamelModel):
    ok: bool
    ride: RideOut


class PayIn(CamelModel):
    method_id: str


class PaymentOut(CamelModel):
    id: str
    ride_id: str
    method_id: str
    amount: int
    status: str
    reference: str
    created_at: str


# --- driver -------------------------------------------------------------


class AvailabilityIn(CamelModel):
    auto_accept: bool | None = None
    categories: list[str] | None = None
    max_pickup_km: float | None = None


class AvailabilityOut(CamelModel):
    auto_accept: bool
    categories: list[str]
    max_pickup_km: float


class OnlineIn(CamelModel):
    online: bool
    latitude: float | None = None
    longitude: float | None = None


class DocumentOut(CamelModel):
    id: str
    name: str
    description: str
    status: str
    expires_on: str | None = None


class EarningsPointOut(CamelModel):
    label: str
    amount: int
    trips: int


class EarningsOut(CamelModel):
    period: str
    gross: int
    commission: int
    net: int
    trips: int
    distance_km: float
    online_hours: float
    change_pct: float
    series: list[EarningsPointOut] = []


class DriverStateOut(CamelModel):
    online: bool
    availability: AvailabilityOut
    position: Coordinates | None = None
    vehicle: VehicleOut | None = None
    documents: list[DocumentOut] = []
    verification_status: str = "unverified"
    today: EarningsOut


class DriverProfileIn(CamelModel):
    full_name: str | None = None
    email: str | None = None
    national_id: str | None = None
    licence_number: str | None = None
    district: str | None = None
    vehicle_make: str | None = None
    vehicle_model: str | None = None
    vehicle_plate: str | None = None
    vehicle_color: str | None = None
    vehicle_year: int | None = None
    category_id: str | None = None


class OkOut(CamelModel):
    ok: bool = True
