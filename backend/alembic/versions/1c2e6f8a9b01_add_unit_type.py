"""add unit type column

Revision ID: 1c2e6f8a9b01
Revises: 11d18a96ed68
Create Date: 2026-03-26 23:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "1c2e6f8a9b01"
down_revision: Union[str, Sequence[str], None] = "11d18a96ed68"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "units",
        sa.Column("type", sa.String(length=20), nullable=False, server_default="default"),
    )
    op.execute("UPDATE units SET type = 'default' WHERE type IS NULL")
    op.alter_column("units", "type", server_default=None)


def downgrade() -> None:
    op.drop_column("units", "type")

