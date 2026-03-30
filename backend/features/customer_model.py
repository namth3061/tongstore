"""Customer model."""
from sqlalchemy import Enum as SAEnum, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from config.enum.enum_user import UserRole, UserStatus
from core.basemodel import BaseModel


class Customer(BaseModel):
    __tablename__ = "customers"

    email: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=True)   # nullable for OAuth-only accounts
    google_id: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True, index=True)
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), unique=True, nullable=True, index=True)  # nullable for OAuth-only
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    province:  Mapped[str | None] = mapped_column(String(100), nullable=True)
    district:  Mapped[str | None] = mapped_column(String(100), nullable=True)
    ward:      Mapped[str | None] = mapped_column(String(100), nullable=True)
    role: Mapped[str] = mapped_column(SAEnum(UserRole), default=UserRole.USER, nullable=False)
    status: Mapped[str] = mapped_column(SAEnum(UserStatus), default=UserStatus.ACTIVE, nullable=False)

    orders: Mapped[list["Order"]] = relationship("Order", back_populates="customer")
