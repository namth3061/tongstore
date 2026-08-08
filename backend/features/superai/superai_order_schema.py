from datetime import datetime

from pydantic import BaseModel


class SuperaiOrderResponse(BaseModel):
    id: str
    superai_code: str
    shortcode: str | None = None
    soc: str | None = None
    order_id: str | None = None
    carrier_code: str | None = None
    carrier_name: str | None = None
    receiver_name: str | None = None
    receiver_phone: str | None = None
    receiver_address: str | None = None
    amount: int = 0
    weight: int = 0
    fee: int = 0
    status: str | None = None
    status_name: str | None = None
    reason_text: str | None = None
    last_event_type: str | None = None
    sa_updated_at: str | None = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SuperaiOrderListResponse(BaseModel):
    data: list[SuperaiOrderResponse]
    total: int
    page: int = 1
    limit: int = 20


# ── Tra cứu công khai bằng SĐT (chỉ đơn SuperAI) ─────────────────────────────

class SuperaiTrackItem(BaseModel):
    name: str
    quantity: int = 1


class SuperaiTrackOrder(BaseModel):
    superai_code: str
    shortcode: str | None = None
    carrier_code: str | None = None    # mã vận đơn của đơn vị vận chuyển
    carrier_name: str | None = None
    status: str | None = None
    status_name: str | None = None
    carrier_status_name: str | None = None  # trạng thái chi tiết của ĐVVC (theo dõi hành trình)
    link_tracking: str | None = None        # link tra cứu hành trình trên trang ĐVVC
    est_delivery_from: str | None = None     # ngày dự kiến giao (ước lượng) — sớm nhất, YYYY-MM-DD
    est_delivery_to: str | None = None       # ngày dự kiến giao (ước lượng) — muộn nhất, YYYY-MM-DD
    amount: int = 0                    # tiền thu hộ (COD)
    receiver_name: str | None = None
    receiver_phone: str | None = None
    receiver_address: str | None = None  # giao đến đâu (địa chỉ người nhận)
    items: list[SuperaiTrackItem] = []
    updated_at: str | None = None


class SuperaiTrackListResponse(BaseModel):
    phone: str
    total: int
    orders: list[SuperaiTrackOrder] = []
