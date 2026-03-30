"""StockAdjustment model — audit log for manual stock changes."""
from sqlalchemy import Enum as SAEnum, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from core.basemodel import BaseModel


class StockAdjustment(BaseModel):
    """
    Audit log of manual stock adjustments made via the inventory page.
    """
    __tablename__ = "stock_adjustments"

    product_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    admin_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    type: Mapped[str] = mapped_column(String(20), nullable=False)  # IMPORT | EXPORT | CORRECTION
    quantity_delta: Mapped[int] = mapped_column(Integer, nullable=False)
    stock_before: Mapped[int] = mapped_column(Integer, nullable=False)
    stock_after: Mapped[int] = mapped_column(Integer, nullable=False)
    note: Mapped[str | None] = mapped_column(String(500), nullable=True)
