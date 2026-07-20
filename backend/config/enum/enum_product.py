try:
    from enum import StrEnum  # Python 3.11+
except ImportError:  # Python 3.10 and older
    from enum import Enum

    class StrEnum(str, Enum):
        """Backport of enum.StrEnum: str-valued members whose str() is the value."""
        def __str__(self) -> str:
            return str(self.value)


class OrderStatus(StrEnum):
    CANCELLED = "cancelled"
    PENDING   = "pending"
    ORDERING  = "ordering"
    CONFIRMED = "confirmed"
    SHIPPING  = "shipping"
    DELIVERED = "delivered"


class OrderStage(StrEnum):
    """
    Trạng thái xử lý đơn phần 1 — hành trình hàng quốc tế về VN.
    Admin đặt thủ công. Phần 2 (vận chuyển nội địa) lấy realtime từ SuperAI.
    """
    ORDERED        = "ordered"          # Đã đặt hàng
    PURCHASING     = "purchasing"       # Đang mua hàng
    SHIPPING_TO_VN = "shipping_to_vn"   # Đang về VN
    ARRIVED_VN     = "arrived_vn"       # Đã về VN
    SIGNED_VN      = "signed_vn"        # Đã ký kho VN
    DOMESTIC       = "domestic"         # Đang giao nội địa
    DONE           = "done"             # Hoàn tất


# Nhãn hiển thị tiếng Việt cho từng OrderStage.
ORDER_STAGE_LABELS: dict[str, str] = {
    OrderStage.ORDERED.value:        "Đã đặt hàng",
    OrderStage.PURCHASING.value:     "Đang mua hàng",
    OrderStage.SHIPPING_TO_VN.value: "Đang về VN",
    OrderStage.ARRIVED_VN.value:     "Đã về VN",
    OrderStage.SIGNED_VN.value:      "Đã ký kho VN",
    OrderStage.DOMESTIC.value:       "Đang giao nội địa",
    OrderStage.DONE.value:           "Hoàn tất",
}


def order_stage_label(stage: str | None) -> str:
    """Nhãn hiển thị cho một order_stage (fallback = chính giá trị)."""
    if not stage:
        return ORDER_STAGE_LABELS[OrderStage.ORDERED.value]
    return ORDER_STAGE_LABELS.get(str(stage), str(stage))
