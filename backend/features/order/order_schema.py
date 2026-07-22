from datetime import datetime

from pydantic import BaseModel, Field, model_validator, field_validator, computed_field
from typing import Optional

from config.enum.enum_product import OrderStatus, OrderStage
from config.enum.enum_product import order_stage_label as _stage_label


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


class AdminOrderCreate(OrderCreate):
    """Admin-only: optional SuperAI shipment on the same request."""
    superai_carrier_code: str | None = None
    shipping_province: str | None = None
    shipping_district: str | None = None
    shipping_commune: str | None = None

    @field_validator("superai_carrier_code", mode="before")
    @classmethod
    def _strip_carrier(cls, v):
        if v is None:
            return None
        s = str(v).strip()
        return s or None

    @model_validator(mode="after")
    def _superai_requires_hierarchy(self):
        if not self.superai_carrier_code:
            return self
        missing = []
        if not (self.shipping_province or "").strip():
            missing.append("shipping_province")
        if not (self.shipping_district or "").strip():
            missing.append("shipping_district")
        if not (self.shipping_commune or "").strip():
            missing.append("shipping_commune")
        if missing:
            raise ValueError(
                "Khi tạo vận đơn SuperAI, cần điền Tỉnh/Thành, Quận/Huyện, Phường/Xã "
                "(tên khớp danh mục khu vực SuperAI)."
            )
        if not (self.customer_name or "").strip() or not (self.customer_phone or "").strip():
            raise ValueError("Khi tạo vận đơn SuperAI, cần họ tên và SĐT người nhận.")
        if not (self.customer_address or "").strip():
            raise ValueError("Khi tạo vận đơn SuperAI, cần địa chỉ giao hàng (đường/số nhà).")
        return self


# ── Read ───────────────────────────────────────────────────────────────────────

class OrderResponse(BaseModel):
    """Full order response (admin)."""
    id: str
    status: OrderStatus
    order_stage: str = OrderStage.ORDERED.value
    order_stage_note: str | None = None
    subtotal: int
    tax: int
    total: int
    customer_name: str | None = None
    customer_phone: str | None = None
    customer_address: str | None = None
    superai_carrier_code: str | None = None
    superai_carrier_name: str | None = None
    superai_superai_code: str | None = None
    superai_shortcode: str | None = None
    superai_carrier_tracking: str | None = None
    superai_sync_error: str | None = None
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemResponse] = []
    customer: Optional[OrderCustomerResponse] = None

    class Config:
        from_attributes = True

    @computed_field
    @property
    def order_stage_label(self) -> str:
        return _stage_label(self.order_stage)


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


class OrderStageUpdate(BaseModel):
    """Admin sets the international-journey stage (phần 1) + optional note."""
    order_stage: OrderStage
    order_stage_note: str | None = Field(None, max_length=500)


# ── Public order tracking (tra cứu bằng SĐT, không cần đăng nhập) ────────────────

class TrackingItem(BaseModel):
    product_name: str | None = None
    unit_name: str | None = None
    size: str | None = None
    quantity: int


class TrackingShipping(BaseModel):
    """Phần 2: trạng thái vận chuyển nội địa realtime từ SuperAI."""
    superai_code: str | None = None
    shortcode: str | None = None
    carrier_name: str | None = None
    carrier_tracking: str | None = None
    status: str | None = None
    status_name: str | None = None


class OrderTrackingResponse(BaseModel):
    id: str
    created_at: datetime
    status: OrderStatus
    total: int
    cod: int = 0  # Tiền thu hộ khi giao (gửi cho ĐVVC = order.total)
    order_stage: str
    order_stage_label: str
    order_stage_note: str | None = None
    items: list[TrackingItem] = []
    shipping: TrackingShipping | None = None


class OrderTrackingListResponse(BaseModel):
    phone: str
    total: int
    orders: list[OrderTrackingResponse] = []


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
    superai_carrier_code: str | None = None
    shipping_province: str | None = None
    shipping_district: str | None = None
    shipping_commune: str | None = None

    @field_validator("superai_carrier_code", mode="before")
    @classmethod
    def _strip_carrier_edit(cls, v):
        if v is None:
            return None
        s = str(v).strip()
        return s or None

    @model_validator(mode="after")
    def _superai_edit_requires_hierarchy(self):
        if not self.superai_carrier_code:
            return self
        missing = []
        if not (self.shipping_province or "").strip():
            missing.append("shipping_province")
        if not (self.shipping_district or "").strip():
            missing.append("shipping_district")
        if not (self.shipping_commune or "").strip():
            missing.append("shipping_commune")
        if missing:
            raise ValueError(
                "Khi tạo vận đơn SuperAI, cần điền Tỉnh/Thành, Quận/Huyện, Phường/Xã "
                "(tên khớp danh mục khu vực SuperAI)."
            )
        if not (self.customer_name or "").strip() or not (self.customer_phone or "").strip():
            raise ValueError("Khi tạo vận đơn SuperAI, cần họ tên và SĐT người nhận.")
        if not (self.customer_address or "").strip():
            raise ValueError("Khi tạo vận đơn SuperAI, cần địa chỉ giao hàng (đường/số nhà).")
        return self
