# Genda API

FastAPI backend for the Genda ride-hailing app. PostgreSQL (Neon) stores the
data. The mobile app talks to this service with a bearer token.

## What it does today

| Area | Endpoints |
| --- | --- |
| Login | `POST /v1/auth/request-otp`, `POST /v1/auth/verify-otp`, `GET/PATCH /v1/auth/me` |
| Places | `GET /v1/places?q=`, `GET /v1/places/popular`, `GET /v1/categories` |
| Price | `POST /v1/quotes` |
| Passenger rides | `POST /v1/rides`, `GET /v1/rides/active`, `GET /v1/rides`, `GET /v1/rides/{id}`, `POST /v1/rides/{id}/cancel`, `POST /v1/rides/{id}/rate`, `POST /v1/rides/{id}/pay` |
| Payments | `GET /v1/payments` |
| Driver | `GET /v1/driver/state`, `POST /v1/driver/online`, `PATCH /v1/driver/availability`, `GET/PATCH /v1/driver/profile`, `GET /v1/driver/offers`, `POST /v1/driver/rides/{id}/accept`, `.../decline`, `.../arrived`, `.../verify`, `.../complete`, `GET /v1/driver/rides/active`, `GET /v1/driver/trips`, `GET /v1/driver/earnings` |
| Service | `GET /health`, docs at `/docs` |

Money is in whole RWF. Prices come from one function in `app/pricing.py`, and the
parts of a receipt always add up to its total.

## Run it locally

```bash
cd backend
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt   # Windows
# source .venv/bin/activate && pip install -r requirements.txt  # macOS / Linux

cp .env.example .env        # then edit DATABASE_URL and JWT_SECRET
.venv/Scripts/python.exe -m app.cli init    # run the migrations, add demo data
.venv/Scripts/python.exe -m app.cli serve   # API on 0.0.0.0:8000 (add --reload to auto-restart)
```

Open http://127.0.0.1:8000/docs. `API_HOST` and `API_PORT` in `.env` change
the listen address. The default `0.0.0.0` accepts phones on the same Wi-Fi;
set `API_HOST=127.0.0.1` to keep the API on this computer only.

### Test from a phone on the same Wi-Fi

1. Find the computer's Wi-Fi IPv4 address with `ipconfig` (for example
   `192.168.1.20`).
2. Allow the API through the Windows firewall on a private network when asked
   (or add a rule for port 8000).
3. On the phone open `http://<that-address>:8000/health` in a browser. It must
   show `{"status":"ok",...}`.
4. Start Expo in LAN mode from the project root: `npx expo start --lan`.
5. In the app, the API address comes from the Expo host automatically. To set
   it by hand, copy `.env.example` to `.env.local` and set
   `EXPO_PUBLIC_API_URL=http://<that-address>:8000`, then reload the app.

## Database

Paste the connection string from the Neon dashboard into `DATABASE_URL`. The app
accepts it exactly as Neon gives it:

```
postgresql://USER:PASSWORD@ep-xxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

`app/config.py` adds the async driver name (`+asyncpg`) and changes the libpq
parameters (`sslmode`, `channel_binding`) to the ones asyncpg understands. Use the
`-pooler` host so Neon can reuse connections. Then run `python -m app.cli init`
once to build the schema and add the demo rows.

### Schema changes (Alembic)

The tables are made by Alembic migrations in `migrations/versions`. The API never
creates or drops tables on start, so a deploy cannot lose rows. Only migrations
change the schema.

```bash
# apply every migration the database has not seen yet
.venv/Scripts/python.exe -m app.cli migrate      # same as: alembic upgrade head

# see where the database is
.venv/Scripts/python.exe -m alembic current
```

To change the schema, edit `app/models.py`, then make a new migration. Read the
generated file before you apply it.

```bash
.venv/Scripts/python.exe -m alembic revision --autogenerate -m "add offers table"
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m alembic check        # the models and the database agree
```

Rules for Neon:

- Never edit a migration that is already applied. Add a new one instead.
- Run `alembic upgrade head` before the new code serves traffic. The Docker
  image does this on boot.
- To undo the last migration, run `alembic downgrade -1`.
- To take the schema to a fixed version on a fresh database, run `alembic upgrade <rev>`.
- A database built before Alembic was added already has the tables. Mark it as
  up to date once with `alembic stamp head`, then check it with `alembic check`.

## Login code limits

`POST /v1/auth/request-otp` is limited so nobody can spend your SMS credit with
repeat requests. Every request is written to the `otp_requests` table. When a
limit is reached the API answers `429` with a `Retry-After` header (seconds) and
a short message.

| Limit | Setting | Default |
| --- | --- | --- |
| Wait between requests, one phone | `OTP_COOLDOWN_SECONDS` | 60 |
| Requests per phone per hour | `OTP_PHONE_MAX_PER_HOUR` | 5 |
| Requests per phone per day | `OTP_PHONE_MAX_PER_DAY` | 12 |
| Requests per IP per hour | `OTP_IP_MAX_PER_HOUR` | 30 |

Behind a proxy (Render), set `TRUST_PROXY_HEADERS=true` so the IP comes from
`X-Forwarded-For` and not from the proxy. Rows older than one day are deleted at
the next request.

## Login codes

- With `SENT_API_KEY` and `SENT_PROJECT_ID` set, the code goes out by SMS.
- Without them, or with `ALLOW_DEV_OTP=true`, the code is returned as `devCode`
  in the response and written to the server log. Turn this off in production.

## Demo accounts

| Phone | Role | Name |
| --- | --- | --- |
| `+250788123456` | passenger | Aline Mutoni |
| `+250722908331` | driver | Jean Bosco Habimana |

## Check it

```bash
.venv/Scripts/python.exe scripts/smoke.py
```

The script builds a temporary SQLite file from the migrations, books a ride,
accepts it as the driver, starts it with the trip code, ends it, pays and rates
it, then deletes the file.

## Deploy

A `Dockerfile` is in this folder. On Render: new Web Service, this folder as the
root, Docker runtime. Set `DATABASE_URL`, `JWT_SECRET`, `ALLOW_DEV_OTP=false`,
`TRUST_PROXY_HEADERS=true`, and the Sent keys as environment variables. The image runs `alembic upgrade head`
before it starts the server, so a new deploy moves the Neon schema forward and
keeps the rows. Free tiers sleep when idle, so set the app to wake before a demo.
