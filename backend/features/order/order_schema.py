from datetime import datetime

from pydantic import BaseModel, Field, model_validator
from typing import Optional

from config.enum.enum_product import OrderStatus


# ── Nested customer object for order response ──────────────────────────────────────

class OrderCustomerResponse(BaseModel):
    id: Optional[str] = None
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None

    class Config:
        from_attributes = True


# ── Order item ──────────────────────────────────────────────────────────────────

class OrderItemBase(BaseModel):
    product_id: str
    quantity: int = Field(..., ge=1)
    unit_id: str | None = None              # stored in DB; required in input
    size: str | None = None                  # for display only (unit size name)


class OrderItemCreate(OrderItemBase):
    unit_id: str = Field(..., min_length=1)   # required for stock validation


class OrderItemResponse(OrderItemBase):
    id: str
    price_at_purchase: int
    product_name: Optional[str] = None
    unit_name: Optional[str] = None         # resolved from unit relationship

    class Config:
        from_attributes = True

    @model_validator(mode="wrap")
    def _resolve_relations(cls, data, handler):
        # Support both dict (API input) and ORM object (from_attributes=True)
        if hasattr(data, "product"):
            data = {
                "id": data.id,
                "product_id": data.product_id,
                "quantity": data.quantity,
                "unit_id": data.unit_id,
                "size": data.size,
                "price_at_purchase": data.price_at_purchase,
                "product_name": getattr(data.product, "name", None),
                "unit_name": getattr(data.unit, "name", None),
            }
        return handler(data)


# ── Create ─────────────────────────────────────────────────────────────────────

class OrderCreate(BaseModel):
    """Place a new order (customer-facing or admin)."""
    items: list[OrderItemCreate]
    customer_name: str | None = None
    customer_phone: str | None = None
    customer_address: str | None = None


# ── Read ───────────────────────────────────────────────────────────────────────

class OrderResponse(BaseModel):
    """Full order response (admin)."""
    id: str
    status: OrderStatus
    subtotal: int
    tax: int
    total: int
    customer_name: str | None = None
    customer_phone: str | None = None
    customer_address: str | None = None
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemResponse] = []
    customer: Optional[OrderCustomerResponse] = None

    class Config:
        from_attributes = True


class OrderListResponse(BaseModel):
    """Paginated order list response."""
    data: list[OrderResponse]
    total: int
    page: int = 1
    limit: int = 20


# ── Update ─────────────────────────────────────────────────────────────────────

class OrderStatusUpdate(BaseModel):
    """Update order status — validates transitions in service layer."""
    status: OrderStatus


class OrderShippingUpdate(BaseModel):
    """Update shipping info on an existing order."""
    customer_name: str | None = Field(None, min_length=1, max_length=100)
    customer_phone: str | None = Field(None, max_length=20)
    customer_address: str | None = Field(None, max_length=500)


class OrderEditUpdate(BaseModel):
    """
    Edit order items and/or shipping info.
    Only allowed for PENDING / ORDERING / CONFIRMED orders.
    Editing items recalculates subtotal, tax, total and adjusts stock.
    """
    customer_name: str | None = Field(None, min_length=1, max_length=100)
    customer_phone: str | None = Field(None, max_length=20)
    customer_address: str | None = Field(None, max_length=500)
    items: list[OrderItemCreate] | None = None   # replace all items if provided
