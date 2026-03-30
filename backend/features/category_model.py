"""Category model."""
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.basemodel import BaseModel


class Category(BaseModel):
    __tablename__ = "categories"

    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)

    products: Mapped[list["Product"]] = relationship("Product", back_populates="category")
