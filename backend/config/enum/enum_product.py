from enum import StrEnum


class OrderStatus(StrEnum):
    CANCELLED = "cancelled"
    PENDING   = "pending"
    ORDERING  = "ordering"
    CONFIRMED = "confirmed"
    SHIPPING  = "shipping"
    DELIVERED = "delivered"
