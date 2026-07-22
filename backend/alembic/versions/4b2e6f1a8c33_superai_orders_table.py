"""superai_orders table (webhook ingest)

Revision ID: 4b2e6f1a8c33
Revises: 3a1c7d9e0f21
Create Date: 2026-07-22

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "4b2e6f1a8c33"
down_revision: Union[str, Sequence[str], None] = "3a1c7d9e0f21"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "superai_orders",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("superai_code", sa.String(length=120), nullable=False),
        sa.Column("shortcode", sa.String(length=40), nullable=True),
        sa.Column("soc", sa.String(length=64), nullable=True),
        sa.Column("order_id", sa.String(length=36), nullable=True),
        sa.Column("carrier_code", sa.String(length=40), nullable=True),
        sa.Column("carrier_name", sa.String(length=80), nullable=True),
        sa.Column("receiver_name", sa.String(length=120), nullable=True),
        sa.Column("receiver_phone", sa.String(length=30), nullable=True),
        sa.Column("receiver_address", sa.String(length=500), nullable=True),
        sa.Column("amount", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("weight", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("fee", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("status", sa.String(length=40), nullable=True),
        sa.Column("status_name", sa.String(length=120), nullable=True),
        sa.Column("reason_code", sa.String(length=40), nullable=True),
        sa.Column("reason_text", sa.String(length=255), nullable=True),
        sa.Column("last_event_type", sa.String(length=40), nullable=True),
        sa.Column("sa_created_at", sa.String(length=40), nullable=True),
        sa.Column("sa_updated_at", sa.String(length=40), nullable=True),
        sa.Column("sa_pushed_at", sa.String(length=40), nullable=True),
        sa.Column("raw", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["order_id"], ["orders.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("superai_code", name="uq_superai_orders_superai_code"),
    )
    op.create_index("ix_superai_orders_superai_code", "superai_orders", ["superai_code"])
    op.create_index("ix_superai_orders_soc", "superai_orders", ["soc"])


def downgrade() -> None:
    op.drop_index("ix_superai_orders_soc", table_name="superai_orders")
    op.drop_index("ix_superai_orders_superai_code", table_name="superai_orders")
    op.drop_table("superai_orders")
