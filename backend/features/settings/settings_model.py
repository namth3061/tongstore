"""Site settings model — key/value store for store-wide configuration."""
from sqlalchemy import String, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column

from core.basemodel import BaseModel


class Settings(BaseModel):
    """
    Single-row key/value store for all store-wide settings.

    Upsert strategy: the admin API always creates-or-updates by key.
    All keys are unique — only one active row per key.
    """

    __tablename__ = "settings"

    key: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        nullable=False,
        index=True,
    )
    value: Mapped[str | None] = mapped_column(Text, nullable=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    group: Mapped[str] = mapped_column(String(50), nullable=False, default="general")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
