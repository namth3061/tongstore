"""add tiktok_url to products

Revision ID: 5c3f7a2b9d44
Revises: 4b2e6f1a8c33
Create Date: 2026-11-04

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "5c3f7a2b9d44"
down_revision: Union[str, Sequence[str], None] = "4b2e6f1a8c33"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("products", sa.Column("tiktok_url", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("products", "tiktok_url")
