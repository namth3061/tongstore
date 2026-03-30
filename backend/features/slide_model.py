"""Slide model — banner images for the storefront hero slider."""
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from core.basemodel import BaseModel


class Slide(BaseModel):
    __tablename__ = "slides"

    image: Mapped[str] = mapped_column(String(500), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    subtitle: Mapped[str] = mapped_column(String(500), nullable=False)
    cta: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    is_active: Mapped[bool] = mapped_column(default=True)
    sort_order: Mapped[int] = mapped_column(default=0)
