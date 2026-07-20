"""Order and OrderItem models."""
from sqlalchemy import Enum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from config.enum.enum_product import OrderStatus, OrderStage
from core.basemodel import BaseModel


class Order(BaseModel):
    __tablename__ = "orders"

    customer_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("customers.id"), nullable=True)
    status: Mapped[str] = mapped_column(
        Enum(OrderStatus, native_enum=False, values_callable=lambda x: [e.value for e in x]),
        default=OrderStatus.PENDING,
        nullable=False,
    )
    # Phần 1: trạng thái hành trình quốc tế → VN (admin đặt thủ công) + ghi chú tự do.
    order_stage: Mapped[str] = mapped_column(
        String(30), default=OrderStage.ORDERED.value, server_default=OrderStage.ORDERED.value, nullable=False
    )
    order_stage_note: Mapped[str | None] = mapped_column(String(500), nullable=True)
    subtotal: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    tax: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    customer_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    customer_phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    customer_address: Mapped[str | None] = mapped_column(String(500), nullable=True)

    superai_carrier_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    superai_carrier_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    superai_superai_code: Mapped[str | None] = mapped_column(String(120), nullable=True)
    superai_shortcode: Mapped[str | None] = mapped_column(String(40), nullable=True)
    superai_carrier_tracking: Mapped[str | None] = mapped_column(String(80), nullable=True)
    superai_sync_error: Mapped[str | None] = mapped_column(String(500), nullable=True)

    customer: Mapped["Customer"] = relationship("Customer", back_populates="orders")
    items: Mapped[list["OrderItem"]] = relationship(
        "OrderItem", back_populates="order", cascade="all, delete-orphan"
    )


class OrderItem(BaseModel):
    """
    OrderItem model.

    Normalization:
      1NF: ✓ atomic values only (no repeating groups, no CSV strings)
      2NF: ✓ full-key dependency: (order_id, product_id, unit_id) → all non-key columns
      3NF: ✓ no transitive dependency; unit_name is accessed via ProductUnit → Unit relationship
    """
    __tablename__ = "order_items"

    order_id: Mapped[str] = mapped_column(String(36), ForeignKey("orders.id"), nullable=False)
    product_id: Mapped[str] = mapped_column(String(36), ForeignKey("products.id"), nullable=False)
    unit_id: Mapped[str] = mapped_column(String(36), ForeignKey("units.id"), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    size: Mapped[str | None] = mapped_column(String(20), nullable=True)
    price_at_purchase: Mapped[int] = mapped_column(Integer, nullable=False)

    order: Mapped["Order"] = relationship("Order", back_populates="items")
    product: Mapped["Product"] = relationship("Product", back_populates="order_items")
    unit: Mapped["Unit"] = relationship("Unit", back_populates="order_items")
