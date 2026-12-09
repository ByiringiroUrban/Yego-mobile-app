"""Genda API entry point."""

from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, driver, places, quotes, rides

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")

# The schema is owned by Alembic (see app/migrate.py). Apply it before the
# server starts:
#
#     python -m app.cli migrate
#
# The Docker image does this on boot. Nothing here creates or drops tables, so
# a deploy can never lose rows.
app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    docs_url="/docs",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/v1"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(places.router, prefix=API_PREFIX)
app.include_router(quotes.router, prefix=API_PREFIX)
app.include_router(rides.router, prefix=API_PREFIX)
app.include_router(driver.router, prefix=API_PREFIX)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "environment": settings.environment, "sms": settings.sms_configured}


@app.get("/")
async def root() -> dict:
    return {"name": settings.app_name, "docs": "/docs", "api": API_PREFIX}
