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

# Start the API (uses the venv, listens on 0.0.0.0:8000)
./start.sh          # Git Bash, macOS, Linux
start.bat           # Windows: double-click, or run in cmd / PowerShell
```

`start.sh` and `start.bat` only start the API. They use the venv in
`backend/.venv` and listen on `0.0.0.0:8000`, so a phone on the same Wi-Fi can
reach the API. If the venv is missing, the script prints the two commands that
make it. To change the address or port, set `API_HOST` and `API_PORT` in the
shell before you start, or run `./start.sh --reload` to restart on code
changes.

Open http://127.0.0.1:8000/docs. `API_HOST` and `API_PORT` in `.env` change
the listen address when you run `python -m app.cli serve` yourself. The default
`0.0.0.0` accepts phones on the same Wi-Fi; set `API_HOST=127.0.0.1` to keep
the API on this computer only.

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

Real SMS goes through Sent (sent.dm), API v3. Set these values in `.env`:

| Variable | Meaning |
| --- | --- |
| `SENT_API_KEY` | API key from the Sent dashboard (Dashboard -> API keys) |
| `SENT_TEMPLATE_ID` | Template UUID or slug that holds the code message |
| `SENT_TEMPLATE_VAR` | Name of the template variable that takes the code. Default `code` |
| `SENT_BASE_URL` | Default `https://api.sent.dm/v3`. Change only for a test server |
| `SENT_SANDBOX` | `true` runs Sent test mode: the request is checked, no SMS is delivered |

Steps:

1. Create an account at sent.dm and verify your email and phone. On a new
   account you get 6 pre-built OTP templates that are already approved for SMS
   (500 sends per day per template), so you can start at once. Open
   Dashboard -> Templates, pick one, and copy its template ID.
   To use your own message and sender number, complete the full account setup
   (KYC and channels), then create a template with category `AUTHENTICATION` or
   `UTILITY` and submit it for review. Use a body like
   `Your Genda code is {{0:variable}}. It expires in 5 minutes.`
2. Open the template in the dashboard and note the name of the variable that
   holds the code (for example `code` or `var_1`). Set `SENT_TEMPLATE_VAR` to
   that name, or to `code` if the template uses `code`. Sent fills the variable
   from the `parameters` field in the request. Every variable in the template
   needs a value.
3. Open Dashboard -> API keys, create a key (role `developer` is enough), and
   copy it into `SENT_API_KEY`. Copy the template UUID (or its slug) into
   `SENT_TEMPLATE_ID`.
4. Set `ALLOW_DEV_OTP=false` and restart the API. `/health` then shows
   `"sms": true`.
5. Request a code on your phone. The response has `"smsSent": true` and no
   `devCode`, and the SMS arrives with the code.

How the code path works:

- When `SENT_API_KEY` and `SENT_TEMPLATE_ID` are both set, the code goes out by
  SMS with one request: `POST /v3/messages`, header `x-api-key`, body
  `{"to": ["+250..."], "channel": ["sms"], "template": {"id": ...,"parameters": {"code": "123456"}}}`.
  The response has `smsSent: true` and no `devCode`.
- When the keys are empty, the code is not sent. With `ALLOW_DEV_OTP=true` the
  response carries `devCode` and the server log shows the code. This is the
  local test path.
- If Sent rejects the request (wrong key, template not approved, no balance),
  the API answers `502` with `Could not send the code by SMS. Try again in a moment.`
  It also deletes the code and the rate-limit record, so the user can retry at
  once and the cooldown does not block them. With `ALLOW_DEV_OTP=true` it
  falls back to `devCode` instead. Set `ALLOW_DEV_OTP=false` in production.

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
`TRUST_PROXY_HEADERS=true`, `SENT_API_KEY`, `SENT_TEMPLATE_ID` and
`SENT_TEMPLATE_VAR` as environment variables. The image runs `alembic upgrade head`
before it starts the server, so a new deploy moves the Neon schema forward and
keeps the rows. Free tiers sleep when idle, so set the app to wake before a demo.
