"""add product_units unit_default_id

Revision ID: 8b7f3d21c4aa
Revises: 1c2e6f8a9b01
Create Date: 2026-03-26 23:55:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "8b7f3d21c4aa"
down_revision: Union[str, Sequence[str], None] = "1c2e6f8a9b01"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("product_units", sa.Column("unit_default_id", sa.String(length=36), nullable=True))
    op.execute("UPDATE product_units SET unit_default_id = unit_id WHERE unit_default_id IS NULL")
    op.alter_column("product_units", "unit_default_id", nullable=False)
    op.create_index(
        op.f("ix_product_units_unit_default_id"),
        "product_units",
        ["unit_default_id"],
        unique=False,
    )
    op.create_foreign_key(
        "fk_product_units_unit_default_id_units",
        "product_units",
        "units",
        ["unit_default_id"],
        ["id"],
    )


def downgrade() -> None:
    op.drop_constraint("fk_product_units_unit_default_id_units", "product_units", type_="foreignkey")
    op.drop_index(op.f("ix_product_units_unit_default_id"), table_name="product_units")
    op.drop_column("product_units", "unit_default_id")

