"""
SuperaiOrder — đơn hàng nhận về từ SuperAI qua webhook.

Đây là bảng ĐỘC LẬP với `orders` nội bộ: đơn trên SuperAI dùng dòng sản phẩm
tự do (không map được product_id/unit_id của catalog mình), nên lưu riêng.
Nếu `soc` trùng id đơn nội bộ thì `order_id` được liên kết + đồng bộ ngược
các trường superai_* trên đơn đó.
"""
from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from core.basemodel import BaseModel


class SuperaiOrder(BaseModel):
    __tablename__ = "superai_orders"

    # Mã định danh SuperAI (payload.code) — khoá upsert, duy nhất.
    superai_code: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    shortcode: Mapped[str | None] = mapped_column(String(40), nullable=True)
    # Mã đơn của mình (seller order code) nếu đơn do store tạo.
    soc: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    # Liên kết tới đơn nội bộ khi soc trùng orders.id.
    order_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("orders.id"), nullable=True)

    carrier_code: Mapped[str | None] = mapped_column(String(40), nullable=True)
    carrier_name: Mapped[str | None] = mapped_column(String(80), nullable=True)

    receiver_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    receiver_phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    receiver_address: Mapped[str | None] = mapped_column(String(500), nullable=True)

    amount: Mapped[int] = mapped_column(Integer, default=0, nullable=False)   # tiền thu hộ (COD)
    weight: Mapped[int] = mapped_column(Integer, default=0, nullable=False)   # gram
    fee: Mapped[int] = mapped_column(Integer, default=0, nullable=False)      # phí ship (fshipment)

    status: Mapped[str | None] = mapped_column(String(40), nullable=True)
    status_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    reason_code: Mapped[str | None] = mapped_column(String(40), nullable=True)
    reason_text: Mapped[str | None] = mapped_column(String(255), nullable=True)

    last_event_type: Mapped[str | None] = mapped_column(String(40), nullable=True)  # update_status / update_weight
    # Mốc thời gian do SuperAI gửi (ISO8601 +07:00) — lưu nguyên chuỗi, tránh lệ thuộc parse tz.
    sa_created_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    sa_updated_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    sa_pushed_at: Mapped[str | None] = mapped_column(String(40), nullable=True)

    # Nguyên văn payload webhook gần nhất (audit + phòng khi SuperAI thêm trường mới).
    raw: Mapped[str | None] = mapped_column(Text, nullable=True)
