"""Unit and ProductUnit models."""
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.basemodel import BaseModel

if TYPE_CHECKING:
    from features.product_model import Product
    from features.order_model import OrderItem


class Unit(BaseModel):
    __tablename__ = "units"

    name: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    type: Mapped[str] = mapped_column(String(20), nullable=False, default="default", server_default="default")

    product_units: Mapped[list["ProductUnit"]] = relationship(
        "ProductUnit",
        back_populates="unit",
        cascade="all, delete-orphan",
        foreign_keys="ProductUnit.unit_id",
    )
    default_for_product_units: Mapped[list["ProductUnit"]] = relationship(
        "ProductUnit",
        back_populates="unit_default",
        foreign_keys="ProductUnit.unit_default_id",
    )
    order_items: Mapped[list["OrderItem"]] = relationship(
        "OrderItem",
        back_populates="unit",
    )


class ProductUnit(BaseModel):
    """
    Bảng trung gian quản lý đơn vị & số lượng cho từng sản phẩm.
    Một sản phẩm có thể có nhiều đơn vị.
    """
    __tablename__ = "product_units"

    product_id: Mapped[str] = mapped_column(String(36), ForeignKey("products.id"), nullable=False, index=True)
    unit_default_id: Mapped[str] = mapped_column(String(36), ForeignKey("units.id"), nullable=False, index=True)
    unit_id: Mapped[str] = mapped_column(String(36), ForeignKey("units.id"), nullable=False, index=True)
    quantity_per_unit: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    product: Mapped["Product"] = relationship("Product", back_populates="product_units")
    unit: Mapped["Unit"] = relationship("Unit", back_populates="product_units", foreign_keys=[unit_id])
    unit_default: Mapped["Unit"] = relationship(
        "Unit",
        back_populates="default_for_product_units",
        foreign_keys=[unit_default_id],
    )
