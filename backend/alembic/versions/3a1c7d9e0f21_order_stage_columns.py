"""order stage columns (international journey status + note)

Revision ID: 3a1c7d9e0f21
Revises: 2f8a9c1d4e2b
Create Date: 2026-07-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "3a1c7d9e0f21"
down_revision: Union[str, Sequence[str], None] = "2f8a9c1d4e2b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # server_default backfills existing rows so the NOT NULL column is valid.
    op.add_column(
        "orders",
        sa.Column("order_stage", sa.String(length=30), nullable=False, server_default="ordered"),
    )
    op.add_column(
        "orders",
        sa.Column("order_stage_note", sa.String(length=500), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("orders", "order_stage_note")
    op.drop_column("orders", "order_stage")
