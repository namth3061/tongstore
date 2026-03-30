"""User model — internal/admin accounts."""
from sqlalchemy import Enum as SAEnum, String
from sqlalchemy.orm import Mapped, mapped_column

from config.enum.enum_user import UserRole, UserStatus
from core.basemodel import BaseModel


class User(BaseModel):
    """Internal/admin accounts only."""
    __tablename__ = "users"

    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    role: Mapped[str] = mapped_column(SAEnum(UserRole), default=UserRole.USER, nullable=False)
    status: Mapped[str] = mapped_column(SAEnum(UserStatus), default=UserStatus.ACTIVE, nullable=False)
