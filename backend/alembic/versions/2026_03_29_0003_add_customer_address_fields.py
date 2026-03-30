"""Add province, district, ward to customers table."""
from alembic import op
import sqlalchemy as sa

revision = "2026_03_29_0003"
down_revision = "a1b2c3d4e5f6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("customers", sa_column=sa.Column("province", sa.String(100), nullable=True))
    op.add_column("customers", sa_column=sa.Column("district", sa.String(100), nullable=True))
    op.add_column("customers", sa_column=sa.Column("ward", sa.String(100), nullable=True))


def downgrade() -> None:
    op.drop_column("customers", "ward")
    op.drop_column("customers", "district")
    op.drop_column("customers", "province")
