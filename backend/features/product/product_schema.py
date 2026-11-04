from datetime import datetime

from pydantic import BaseModel, Field
from features.product.product_media_schema import ProductMediaBase


# ── Nested ────────────────────────────────────────────────────────────────────

class ProductUnitInput(BaseModel):
    """Used when creating/updating product units (admin sends unit_id)."""
    unit_default_id: str | None = Field(default=None, min_length=1)
    unit_id: str = Field(..., min_length=1)
    quantity_per_unit: int = Field(default=1, ge=1)
    is_default: bool = Field(default=False)


class ProductUnitResponse(BaseModel):
    """Full product unit response (includes resolved unit_name)."""
    id: str
    unit_default_id: str
    unit_id: str
    unit_name: str
    quantity_per_unit: int
    is_default: bool

    class Config:
        from_attributes = True


# ── Base ───────────────────────────────────────────────────────────────────────

class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    brand: str = Field(..., min_length=1, max_length=100)
    category_id: str = Field(..., min_length=1)
    price: int = Field(..., ge=0)
    discount_percent: int = Field(default=0, ge=0, le=100)
    image: str = Field(...)
    description: str | None = None
    tiktok_url: str | None = None
    # Quản lý tồn kho
    stock_quantity: int = Field(default=0, ge=0)
    default_unit: str = Field(default="Cái", max_length=50)


# ── Create ─────────────────────────────────────────────────────────────────────

class ProductCreate(ProductBase):
    # Giá nhập — chỉ admin set được
    cost_price: int = Field(default=0, ge=0)
    product_units: list[ProductUnitInput] = Field(default_factory=list, min_length=1)
    media_items: list[ProductMediaBase] = Field(default_factory=list)


class ProductCreateResponse(ProductBase):
    id: str
    cost_price: int
    sell_price: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Read ───────────────────────────────────────────────────────────────────────

class ProductResponse(ProductBase):
    id: str
    sell_price: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProductAdminResponse(ProductBase):
    """Full response — bao gồm giá nhập và đơn vị tính chi tiết."""
    id: str
    cost_price: int
    sell_price: int
    created_at: datetime
    updated_at: datetime
    product_units: list[ProductUnitResponse]

    class Config:
        from_attributes = True


class ProductListResponse(BaseModel):
    products: list[ProductResponse]
    total: int
    page: int = 1
    page_size: int = 12
    total_pages: int = 1


# ── Update ─────────────────────────────────────────────────────────────────────

class ProductUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)
    brand: str | None = Field(None, min_length=1, max_length=100)
    category_id: str | None = Field(None, min_length=1)
    cost_price: int | None = Field(None, ge=0)
    price: int | None = Field(None, ge=0)
    discount_percent: int | None = Field(None, ge=0, le=100)
    image: str | None = None
    description: str | None = None
    tiktok_url: str | None = None
    stock_quantity: int | None = Field(None, ge=0)
    default_unit: str | None = Field(None, max_length=50)
    product_units: list[ProductUnitInput] | None = Field(None, min_length=1)
    media_items: list[ProductMediaBase] | None = None


# ── ProductUnit management ─────────────────────────────────────────────────────

class ProductUnitCreate(ProductUnitInput):
    """Add a new ProductUnit to a product."""
    pass


class ProductUnitUpdate(BaseModel):
    """Update an existing ProductUnit."""
    quantity_per_unit: int | None = Field(None, ge=1)
    is_default: bool | None = Field(None)

