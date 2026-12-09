"""Run Alembic migrations from Python.

    python -m app.cli upgrade

The schema lives in migrations/versions. Never change a migration that is
already applied to the database (Neon): write a new one with

    python -m alembic revision --autogenerate -m "what changed"
"""

from __future__ import annotations

import pathlib

from alembic import command
from alembic.config import Config

BACKEND_DIR = pathlib.Path(__file__).resolve().parent.parent


def alembic_config() -> Config:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    # Keep it working whatever the current directory is.
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    config.set_main_option("prepend_sys_path", str(BACKEND_DIR))
    return config


def run_migrations(revision: str = "head") -> None:
    """Bring the database up to `revision` (default: the latest one)."""
    command.upgrade(alembic_config(), revision)


def migration_head() -> str | None:
    from alembic.script import ScriptDirectory

    return ScriptDirectory.from_config(alembic_config()).get_current_head()
