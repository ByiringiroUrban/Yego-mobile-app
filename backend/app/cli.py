"""Command line tasks.

    python -m app.cli migrate   apply the migrations (Alembic upgrade head)
    python -m app.cli seed      add the demo data (needs the tables first)
    python -m app.cli init      migrate, then seed
    python -m app.cli serve     run the API on API_HOST:API_PORT (default 0.0.0.0:8000)
                                add --reload to restart when code changes
"""

from __future__ import annotations

import asyncio
import sys

from app.config import settings
from app.db import SessionLocal, engine
from app.migrate import run_migrations
from app.seed import seed


async def _seed() -> None:
    async with SessionLocal() as session:
        created = await seed(session)
    print(f"Demo data ready. New rows: {created}")
    await engine.dispose()


def main() -> None:
    command = sys.argv[1] if len(sys.argv) > 1 else "init"
    if command == "migrate":
        run_migrations()
        print("Schema is up to date.")
        return
    if command == "seed":
        asyncio.run(_seed())
        return
    if command == "init":
        run_migrations()
        asyncio.run(_seed())
        return
    if command == "serve":
        import uvicorn

        print(f"Genda API on http://{settings.api_host}:{settings.api_port} (docs at /docs)")
        uvicorn.run(
            "app.main:app",
            host=settings.api_host,
            port=settings.api_port,
            reload="--reload" in sys.argv[1:],
        )
        return
    print(f"Unknown command: {command}")
    raise SystemExit(1)


if __name__ == "__main__":
    main()
