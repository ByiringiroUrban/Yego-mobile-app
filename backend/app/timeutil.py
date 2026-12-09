"""Time helpers.

Every time is stored in UTC. Postgres returns timezone-aware datetimes and SQLite
returns naive ones, so read values with `as_utc` before you compare them.
"""

from __future__ import annotations

import datetime as dt


def utcnow() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def as_utc(value: dt.datetime) -> dt.datetime:
    return value if value.tzinfo else value.replace(tzinfo=dt.timezone.utc)
