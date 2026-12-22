"""End-to-end check of the API against a throwaway SQLite file.

    python scripts/smoke.py

It books a ride as the demo passenger, accepts it as the demo driver, starts it
with the trip code, ends it, pays and rates it.
"""

from __future__ import annotations

import asyncio
import os
import pathlib
import sys

DB_PATH = pathlib.Path(__file__).resolve().parent.parent / "smoke.db"
if DB_PATH.exists():
    DB_PATH.unlink()

os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{DB_PATH.as_posix()}"
os.environ["ALLOW_DEV_OTP"] = "true"
os.environ["JWT_SECRET"] = "smoke-test-secret"

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from httpx import ASGITransport, AsyncClient  # noqa: E402

from app.db import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.migrate import run_migrations  # noqa: E402
from app.pricing import CATEGORIES, round_fare  # noqa: E402
from app.seed import seed  # noqa: E402

PASSENGER_PHONE = "788123456"
DRIVER_PHONE = "722908331"


def check(label: str, condition: bool, detail: str = "") -> None:
    status = "ok" if condition else "FAIL"
    print(f"[{status}] {label}{(' — ' + detail) if detail else ''}")
    if not condition:
        raise SystemExit(1)


async def login(client: AsyncClient, phone: str, role: str) -> tuple[str, dict]:
    requested = await client.post("/v1/auth/request-otp", json={"phone": phone, "role": role})
    check(f"request otp ({role})", requested.status_code == 200, str(requested.status_code))
    again = await client.post("/v1/auth/request-otp", json={"phone": phone, "role": role})
    check(
        f"repeat request limited ({role})",
        again.status_code == 429 and again.headers.get("retry-after", "").isdigit(),
        f"{again.status_code} retry-after={again.headers.get('retry-after')}",
    )
    code = requested.json()["devCode"]
    check(f"dev code returned ({role})", bool(code))

    verified = await client.post("/v1/auth/verify-otp", json={"phone": phone, "code": code})
    check(f"verify otp ({role})", verified.status_code == 200, verified.text[:120])
    body = verified.json()
    return body["token"], body["user"]


async def main() -> None:
    async with SessionLocal() as session:
        await seed(session)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://api") as client:
        health = await client.get("/health")
        check("health", health.status_code == 200 and health.json()["status"] == "ok")

        passenger_token, passenger = await login(client, PASSENGER_PHONE, "passenger")
        check("passenger seeded", passenger["fullName"] == "Aline Mutoni", passenger["fullName"])
        passenger_headers = {"Authorization": f"Bearer {passenger_token}"}

        me = await client.get("/v1/auth/me", headers=passenger_headers)
        check("me", me.status_code == 200 and me.json()["phone"] == "+250788123456")

        places = await client.get("/v1/places", params={"q": "airport"})
        check("place search", places.status_code == 200 and len(places.json()) >= 1)

        categories = await client.get("/v1/categories")
        check("categories", [item["id"] for item in categories.json()] == ["moto", "economy", "comfort", "premium"])

        pickup = (await client.get("/v1/places", params={"q": "Kimironko"})).json()[0]
        destination = (await client.get("/v1/places", params={"q": "Convention"})).json()[0]

        quote = await client.post(
            "/v1/quotes",
            headers=passenger_headers,
            json={"categoryId": "comfort", "pickup": pickup, "destination": destination},
        )
        check("quote", quote.status_code == 200, quote.text[:120])
        fare = quote.json()["fare"]
        distance_km = quote.json()["distanceKm"]
        duration_min = quote.json()["durationMin"]

        # The app and the API round each part and the total to 50 RWF on their
        # own. So the parts can add up to a value that is not the total. Check
        # each part and the total against that same formula.
        rule = CATEGORIES["comfort"]
        raw_base = rule.base_fare
        raw_distance = rule.per_km * max(distance_km, 0)
        raw_time = rule.per_min * max(duration_min, 0)
        raw_total = raw_base + raw_distance + raw_time + int(rule.booking_fee)
        expected_total = round_fare(max(raw_total, int(rule.minimum_fare)))
        check("fare base rounded to 50", fare["base"] == round_fare(raw_base), f"{fare['base']}")
        check(
            "fare distance rounded to 50",
            fare["distance"] == round_fare(raw_distance),
            f"{fare['distance']}",
        )
        check("fare time rounded to 50", fare["time"] == round_fare(raw_time), f"{fare['time']}")
        check("fare booking", fare["booking"] == int(rule.booking_fee), f"{fare['booking']}")
        check("fare total matches formula", fare["total"] == expected_total, f"{fare['total']} vs {expected_total}")
        parts = fare["base"] + fare["distance"] + fare["time"] + fare["booking"]
        check(
            "fare parts within rounding of total",
            abs(parts - fare["total"]) <= 100,
            f"{parts} vs {fare['total']}",
        )
        check("commission is 18%", fare["commission"] == round(fare["total"] * 0.18))

        ride_response = await client.post(
            "/v1/rides",
            headers=passenger_headers,
            json={
                "categoryId": "comfort",
                "paymentMethodId": "cash",
                "pickup": pickup,
                "destination": destination,
            },
        )
        check("create ride", ride_response.status_code == 201, ride_response.text[:200])
        ride = ride_response.json()
        ride_id = ride["id"]
        check("ride searching", ride["status"] == "searching")
        check("trip code for passenger", len(ride["tripCode"]) == 4)
        check("total matches quote", ride["fare"]["total"] == fare["total"])

        duplicate = await client.post(
            "/v1/rides",
            headers=passenger_headers,
            json={"categoryId": "comfort", "paymentMethodId": "cash", "pickup": pickup, "destination": destination},
        )
        check("second active ride blocked", duplicate.status_code == 409)

        driver_token, driver = await login(client, DRIVER_PHONE, "driver")
        driver_headers = {"Authorization": f"Bearer {driver_token}"}

        offline_accept = await client.post(f"/v1/driver/rides/{ride_id}/accept", headers=driver_headers)
        check("offline driver cannot accept", offline_accept.status_code == 409, str(offline_accept.status_code))

        online = await client.post(
            "/v1/driver/online",
            headers=driver_headers,
            json={"online": True, "latitude": -1.9448, "longitude": 30.1016},
        )
        check("driver online", online.status_code == 200 and online.json()["online"] is True)

        offers = await client.get("/v1/driver/offers", headers=driver_headers)
        check("offer visible", offers.status_code == 200 and len(offers.json()) == 1, offers.text[:160])
        check("offer hides trip code", offers.json()[0].get("tripCode") in (None, ""))
        check("offer price is driver earnings", offers.json()[0]["fare"] == fare["driverEarnings"])

        accepted = await client.post(f"/v1/driver/rides/{ride_id}/accept", headers=driver_headers)
        check("accept", accepted.status_code == 200 and accepted.json()["status"] == "arriving", accepted.text[:160])
        check("driver view hides trip code", accepted.json()["tripCode"] == "")

        second_accept = await client.post(f"/v1/driver/rides/{ride_id}/accept", headers=driver_headers)
        check("double accept blocked", second_accept.status_code == 409)

        arrived = await client.post(f"/v1/driver/rides/{ride_id}/arrived", headers=driver_headers)
        check("arrived", arrived.status_code == 200 and arrived.json()["status"] == "arrived")

        wrong = await client.post(
            f"/v1/driver/rides/{ride_id}/verify", headers=driver_headers, json={"code": "0000"}
        )
        check("wrong code rejected", wrong.status_code == 400, wrong.text[:120])

        verified = await client.post(
            f"/v1/driver/rides/{ride_id}/verify",
            headers=driver_headers,
            json={"code": ride["tripCode"]},
        )
        check("trip started", verified.status_code == 200 and verified.json()["ride"]["status"] == "in_progress")

        completed = await client.post(f"/v1/driver/rides/{ride_id}/complete", headers=driver_headers)
        check("complete", completed.status_code == 200 and completed.json()["status"] == "completed")

        payment = await client.post(
            f"/v1/rides/{ride_id}/pay", headers=passenger_headers, json={"methodId": "mtn_momo"}
        )
        check("payment recorded", payment.status_code == 200 and payment.json()["status"] == "paid")
        check("payment amount", payment.json()["amount"] == fare["total"])

        payments = await client.get("/v1/payments", headers=passenger_headers)
        check("payment listed", payments.status_code == 200 and len(payments.json()) == 1)

        rated = await client.post(
            f"/v1/rides/{ride_id}/rate", headers=passenger_headers, json={"stars": 5, "review": "Smooth trip"}
        )
        check("rating", rated.status_code == 200 and rated.json()["rating"]["stars"] == 5)

        history = await client.get("/v1/rides", headers=passenger_headers)
        check("history has the ride", len(history.json()) == 1 and history.json()[0]["status"] == "completed")

        earnings = await client.get("/v1/driver/earnings", params={"period": "today"}, headers=driver_headers)
        body = earnings.json()
        check("earnings", earnings.status_code == 200 and body["gross"] == fare["total"], str(body))
        check("earnings net", body["net"] == fare["driverEarnings"])

        trips = await client.get("/v1/driver/trips", headers=driver_headers)
        check("driver trips", trips.status_code == 200 and len(trips.json()) == 1)

        unauthorised = await client.get("/v1/rides")
        check("auth required", unauthorised.status_code == 401)

        # A new phone: no account until the code is correct, and it keeps the role.
        fresh = await client.post("/v1/auth/request-otp", json={"phone": "788999111", "role": "driver"})
        check("new phone can ask for a code", fresh.status_code == 200, str(fresh.status_code))
        joined = await client.post(
            "/v1/auth/verify-otp", json={"phone": "788999111", "code": fresh.json()["devCode"]}
        )
        check("new account made at verify", joined.status_code == 200, joined.text[:120])
        new_user = joined.json()["user"]
        check("new account keeps the role", new_user["role"] == "driver", new_user["role"])
        new_headers = {"Authorization": f"Bearer {joined.json()['token']}"}
        new_state = await client.get("/v1/driver/state", headers=new_headers)
        check("new driver can read driver state", new_state.status_code == 200, new_state.text[:120])

    await engine.dispose()
    if DB_PATH.exists():
        DB_PATH.unlink()
    print("\nAll checks passed.")


if __name__ == "__main__":
    # Alembic runs its own event loop, so migrate before entering this one.
    run_migrations()
    asyncio.run(main())
