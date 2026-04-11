"""order superai shipping columns

Revision ID: 2f8a9c1d4e2b
Revises: 01eb8e7bea84
Create Date: 2026-04-11

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "2f8a9c1d4e2b"
down_revision: Union[str, Sequence[str], None] = "01eb8e7bea84"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("orders", sa.Column("superai_carrier_code", sa.String(length=20), nullable=True))
    op.add_column("orders", sa.Column("superai_carrier_name", sa.String(length=80), nullable=True))
    op.add_column("orders", sa.Column("superai_superai_code", sa.String(length=120), nullable=True))
    op.add_column("orders", sa.Column("superai_shortcode", sa.String(length=40), nullable=True))
    op.add_column("orders", sa.Column("superai_carrier_tracking", sa.String(length=80), nullable=True))
    op.add_column("orders", sa.Column("superai_sync_error", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("orders", "superai_sync_error")
    op.drop_column("orders", "superai_carrier_tracking")
    op.drop_column("orders", "superai_shortcode")
    op.drop_column("orders", "superai_superai_code")
    op.drop_column("orders", "superai_carrier_name")
    op.drop_column("orders", "superai_carrier_code")
