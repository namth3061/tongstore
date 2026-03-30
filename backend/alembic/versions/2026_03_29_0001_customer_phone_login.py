"""customer phone login — unique phone, optional email

Revision ID: a1b2c3d4e5f6
Revises: xxxx_add_unit_id_order_items
Create Date: 2026-03-29

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, Sequence[str], None] = "xxxx_add_unit_id_order_items"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Backfill unique phone for existing rows (đăng nhập bằng SĐT)
    op.execute(
        """
        UPDATE customers
        SET phone = '09' || SUBSTRING(MD5(id::text) FROM 1 FOR 9)
        WHERE phone IS NULL OR TRIM(phone) = '';
        """
    )
    op.alter_column(
        "customers",
        "email",
        existing_type=sa.String(length=255),
        nullable=True,
    )
    op.alter_column(
        "customers",
        "phone",
        existing_type=sa.String(length=20),
        nullable=False,
    )
    op.create_index(op.f("ix_customers_phone"), "customers", ["phone"], unique=True)


def downgrade() -> None:
    op.drop_index(op.f("ix_customers_phone"), table_name="customers")
    op.alter_column(
        "customers",
        "phone",
        existing_type=sa.String(length=20),
        nullable=True,
    )
    op.alter_column(
        "customers",
        "email",
        existing_type=sa.String(length=255),
        nullable=False,
    )
