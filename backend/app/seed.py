"""Initial Kigali data and the two demo accounts the app already uses."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import DriverDocument, Place, SavedPlace, User, Vehicle

POPULAR = {"place_airport", "place_convention", "place_kimironko", "place_cbd", "place_heights"}

PLACES: list[dict] = [
    ("place_airport", "Kigali International Airport", "KN 5 Rd, Kanombe", "Kanombe", -1.9686, 30.1395, "airport"),
    ("place_convention", "Kigali Convention Centre", "KG 2 Roundabout, Kimihurura", "Kimihurura", -1.9546, 30.0934, "landmark"),
    ("place_heights", "Kigali Heights", "KG 7 Ave, Kimihurura", "Kimihurura", -1.9578, 30.0895, "mall"),
    ("place_kimironko", "Kimironko Market", "KG 11 Ave, Kimironko", "Kimironko", -1.9396, 30.1235, "market"),
    ("place_nyabugogo", "Nyabugogo Bus Park", "KN 3 Rd, Nyabugogo", "Nyabugogo", -1.9396, 30.0452, "bus"),
    ("place_amahoro", "Amahoro National Stadium", "KG 17 Ave, Remera", "Remera", -1.9355, 30.108, "leisure"),
    ("place_cbd", "Kigali CBD — Nyarugenge", "KN 4 Ave, Nyarugenge", "Nyarugenge", -1.949, 30.0588, "office"),
    ("place_gikondo", "Gikondo Business Park", "KK 15 Rd, Gikondo", "Gikondo", -1.9782, 30.073, "office"),
    ("place_kacyiru", "Kacyiru Sector Office", "KG 7 Ave, Kacyiru", "Kacyiru", -1.939, 30.082, "office"),
    ("place_nyarutarama", "Nyarutarama Lake", "KG 9 Ave, Nyarutarama", "Nyarutarama", -1.9333, 30.0995, "leisure"),
    ("place_kicukiro", "Kicukiro Centre", "KK 11 Ave, Kicukiro", "Kicukiro", -1.9731, 30.098, "market"),
    ("place_visioncity", "Vision City Estate", "KG 43 St, Kagugu", "Kagugu", -1.9174, 30.0736, "residence"),
    ("place_kingfaisal", "King Faisal Hospital", "KG 544 St, Kacyiru", "Kacyiru", -1.9448, 30.0925, "hospital"),
    ("place_inema", "Inema Arts Centre", "KG 563 St, Kacyiru", "Kacyiru", -1.9298, 30.0762, "leisure"),
    ("place_chezlando", "Chez Lando Hotel", "KG 11 Ave, Remera", "Remera", -1.9432, 30.1092, "landmark"),
    ("place_sonatube", "Sonatube — Gikondo", "KK 30 Rd, Gikondo", "Gikondo", -1.9645, 30.0818, "landmark"),
    ("place_rebero", "Rebero Viewpoint", "KK 35 Rd, Rebero", "Rebero", -1.9765, 30.0532, "leisure"),
    ("place_mtncenter", "MTN Centre Nyarutarama", "KG 7 Ave, Nyarutarama", "Nyarutarama", -1.9356, 30.0938, "office"),
]

DOCUMENTS = [
    ("national_id", "National ID", "Front and back photo of your Rwandan ID"),
    ("licence", "Driving licence", "Category A or B licence, valid"),
    ("insurance", "Vehicle insurance", "Comprehensive cover with Genda listed"),
    ("roadworthy", "Roadworthiness certificate", "Annual inspection from RURA"),
    ("photo", "Driver photo", "Recent passport-style photo"),
]

DEMO_PASSENGER_PHONE = "+250788123456"
DEMO_DRIVER_PHONE = "+250722908331"


def _place_snapshot(place_id: str) -> dict:
    row = next((item for item in PLACES if item[0] == place_id), PLACES[0])
    return {
        "id": row[0],
        "name": row[1],
        "address": row[2],
        "area": row[3],
        "latitude": row[4],
        "longitude": row[5],
        "kind": row[6],
    }


async def seed(session: AsyncSession) -> dict[str, int]:
    created = {"places": 0, "users": 0, "vehicles": 0}

    if not (await session.execute(select(Place).limit(1))).scalar_one_or_none():
        for place_id, name, address, area, latitude, longitude, kind in PLACES:
            session.add(
                Place(
                    id=place_id,
                    name=name,
                    address=address,
                    area=area,
                    latitude=latitude,
                    longitude=longitude,
                    kind=kind,
                    popular=place_id in POPULAR,
                )
            )
            created["places"] += 1

    passenger = (
        await session.execute(select(User).where(User.phone == DEMO_PASSENGER_PHONE))
    ).scalar_one_or_none()
    if passenger is None:
        passenger = User(
            id="psg_001",
            phone=DEMO_PASSENGER_PHONE,
            full_name="Aline Mutoni",
            role="passenger",
            email="aline.mutoni@gmail.com",
            rating=4.9,
            total_trips=148,
            avatar_color="#0C6B58",
            member_since="March 2024",
            languages=["en", "rw"],
        )
        session.add(passenger)
        # Postgres enforces the foreign key at once, so write the user first.
        await session.flush()
        created["users"] += 1
        session.add_all(
            [
                SavedPlace(id="saved_home", user_id=passenger.id, label="Home", place=_place_snapshot("place_nyarutarama")),
                SavedPlace(id="saved_work", user_id=passenger.id, label="Work", place=_place_snapshot("place_convention")),
                SavedPlace(id="saved_gym", user_id=passenger.id, label="Gym", place=_place_snapshot("place_kacyiru")),
            ]
        )

    driver = (await session.execute(select(User).where(User.phone == DEMO_DRIVER_PHONE))).scalar_one_or_none()
    if driver is None:
        driver = User(
            id="drv_self",
            phone=DEMO_DRIVER_PHONE,
            full_name="Jean Bosco Habimana",
            role="driver",
            is_driver=True,
            email="jb.habimana@gmail.com",
            rating=4.93,
            total_trips=2184,
            avatar_color="#0A5749",
            member_since="February 2021",
            languages=["rw", "en", "fr"],
            verification_status="verified",
            national_id="1198 57 0023 4815",
            licence_number="DL-4021-889",
            district="Gasabo",
            max_pickup_km=12,
            service_categories=["moto", "economy", "comfort", "premium"],
            last_lat=-1.9448,
            last_lng=30.1016,
        )
        session.add(driver)
        await session.flush()
        created["users"] += 1
        session.add(
            Vehicle(
                id="veh_self",
                user_id=driver.id,
                category_id="comfort",
                make="Toyota",
                model="RAV4",
                plate="RAC 778 B",
                color="Pearl white",
                year=2021,
            )
        )
        created["vehicles"] += 1
        for index, (doc_type, name, description) in enumerate(DOCUMENTS):
            session.add(
                DriverDocument(
                    id=f"doc_{doc_type}",
                    user_id=driver.id,
                    doc_type=doc_type,
                    name=name,
                    description=description,
                    status="expired" if doc_type == "insurance" else "verified",
                    expires_on="12 Oct 2026" if doc_type == "insurance" else None,
                )
            )
    else:
        if not (await session.execute(select(Vehicle).where(Vehicle.user_id == driver.id).limit(1))).scalar_one_or_none():
            session.add(
                Vehicle(
                    id="veh_self",
                    user_id=driver.id,
                    category_id="comfort",
                    make="Toyota",
                    model="RAV4",
                    plate="RAC 778 B",
                    color="Pearl white",
                    year=2021,
                )
            )
            created["vehicles"] += 1

    await session.commit()
    return created
