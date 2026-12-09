"""guards and code role

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-09 01:30:00

- otp_codes.role: the account is made only when the code is correct, so the
  login code has to remember which side the caller asked for.
- payments.ride_id is unique: one payment record per ride.
- rides: a partial unique index allows one live ride per passenger, even when
  two book requests arrive at the same moment.
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

ACTIVE_RIDES = sa.text("status IN ('searching', 'arriving', 'arrived', 'in_progress')")


def upgrade() -> None:
    # server_default fills the old rows; then drop it so the model and the
    # database agree (the app always writes the role itself).
    op.add_column(
        "otp_codes",
        sa.Column("role", sa.String(length=16), nullable=False, server_default="passenger"),
    )
    with op.batch_alter_table("otp_codes") as batch:
        batch.alter_column("role", server_default=None)

    op.drop_index("ix_payments_ride_id", table_name="payments")
    op.create_index("ix_payments_ride_id", "payments", ["ride_id"], unique=True)

    op.create_index(
        "uq_rides_active_passenger",
        "rides",
        ["passenger_id"],
        unique=True,
        postgresql_where=ACTIVE_RIDES,
        sqlite_where=ACTIVE_RIDES,
    )


def downgrade() -> None:
    op.drop_index("uq_rides_active_passenger", table_name="rides")

    op.drop_index("ix_payments_ride_id", table_name="payments")
    op.create_index("ix_payments_ride_id", "payments", ["ride_id"], unique=False)

    op.drop_column("otp_codes", "role")
