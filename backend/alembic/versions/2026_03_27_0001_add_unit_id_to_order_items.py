"""add unit_id to order_items

Add unit_id column to order_items table with FK to units.id.
Backfill from product_units.default_unit_id for existing rows.
Also backfill size from units.name for existing rows.

Revision ID: xxxx_add_unit_id_order_items
Revises: 8b7f3d21c4aa
Create Date: 2026-03-27 00:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "xxxx_add_unit_id_order_items"
down_revision: Union[str, Sequence[str], None] = "8b7f3d21c4aa"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add unit_id column nullable first
    op.add_column(
        "order_items",
        sa.Column("unit_id", sa.String(length=36), nullable=True),
    )
    op.create_index(
        op.f("ix_order_items_unit_id"),
        "order_items",
        ["unit_id"],
        unique=False,
    )

    # Backfill unit_id from product_units (default unit for each product)
    op.execute("""
        UPDATE order_items
        SET unit_id = (
            SELECT pu.unit_default_id
            FROM product_units pu
            WHERE pu.product_id = order_items.product_id
            LIMIT 1
        )
        WHERE unit_id IS NULL
    """)

    # Backfill size from units.name where size IS NULL
    op.execute("""
        UPDATE order_items
        SET size = (
            SELECT u.name
            FROM units u
            WHERE u.id = order_items.unit_id
            LIMIT 1
        )
        WHERE size IS NULL
    """)

    # Make unit_id NOT NULL
    op.alter_column("order_items", "unit_id", nullable=False)

    # Add FK to units
    op.create_foreign_key(
        "fk_order_items_unit_id_units",
        "order_items",
        "units",
        ["unit_id"],
        ["id"],
    )


def downgrade() -> None:
    op.drop_constraint("fk_order_items_unit_id_units", "order_items", type_="foreignkey")
    op.drop_index(op.f("ix_order_items_unit_id"), table_name="order_items")
    op.drop_column("order_items", "unit_id")
