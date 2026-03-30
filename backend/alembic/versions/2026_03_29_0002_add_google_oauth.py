"""add google_id + nullable hashed_password/phone for OAuth

Revision ID: a1b2c3d4e5f7
Revises: a1b2c3d4e5f6  (2026_03_29_0001_customer_phone_login)
Create Date: 2026-03-29

Changes:
  - Add google_id (unique, nullable) — links Customer to Google account
  - hashed_password → nullable — OAuth-only accounts have no password
  - phone → nullable — OAuth accounts may not have a phone

Normalization:
  1NF: ✓ (atomic values only; google_id is a single normalized string)
  2NF: ✓ (full-key dependency on id)
  3NF: ✓ (no transitive dependencies)
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a1b2c3d4e5f7"
down_revision: Union[str, Sequence[str], None] = "a1b2c3d4e5f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add google_id column (nullable, unique)
    op.add_column(
        "customers",
        sa.Column("google_id", sa.String(length=255), nullable=True),
    )
    op.create_index(
        op.f("ix_customers_google_id"),
        "customers",
        ["google_id"],
        unique=True,
        postgresql_where=sa.text("google_id IS NOT NULL"),
    )

    # 2. hashed_password → nullable (OAuth-only accounts have no password)
    op.alter_column(
        "customers",
        "hashed_password",
        existing_type=sa.String(length=255),
        nullable=True,
    )

    # 3. phone → nullable (OAuth accounts may not provide a phone)
    op.alter_column(
        "customers",
        "phone",
        existing_type=sa.String(length=20),
        nullable=True,
    )


def downgrade() -> None:
    # Reverse in reverse order

    # Restore phone → NOT NULL
    op.alter_column(
        "customers",
        "phone",
        existing_type=sa.String(length=20),
        nullable=False,
    )

    # Restore hashed_password → NOT NULL
    op.alter_column(
        "customers",
        "hashed_password",
        existing_type=sa.String(length=255),
        nullable=False,
    )

    # Drop google_id
    op.drop_index(op.f("ix_customers_google_id"), table_name="customers")
    op.drop_column("customers", "google_id")
