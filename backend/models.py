from pydantic import BaseModel, Field
from typing import Optional

from features.models import CategoryMedia  # noqa: F401


class ProductBase(BaseModel):
    id: int
    brand: str
    name: str
    category: str  # giay | tui | phu-kien
    price: int
    image: str


class Product(ProductBase):
    description: Optional[str] = None

    class Config:
        from_attributes = True


class ProductsResponse(BaseModel):
    products: list[Product]
    total: int
    page: int
    page_size: int
    total_pages: int


class CategoryResponse(BaseModel):
    id: str
    title: str


class CategoriesResponse(BaseModel):
    categories: list[CategoryResponse]


class SlideResponse(BaseModel):
    id: int
    image: str
    title: str
    subtitle: str
    cta: str


class SlidesResponse(BaseModel):
    slides: list[SlideResponse]


class CartItem(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, default=1)
    size: Optional[str] = None


class OrderCreate(BaseModel):
    items: list[CartItem]
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    customer_address: Optional[str] = None


class OrderResponse(BaseModel):
    id: str
    status: str
    total: int
    message: str


class HealthResponse(BaseModel):
    status: str
    version: str
