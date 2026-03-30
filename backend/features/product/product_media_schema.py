"""
ProductMedia Pydantic schemas — request / response DTOs.
"""
from datetime import datetime

from pydantic import BaseModel, Field


# ── Shared base ────────────────────────────────────────────────────────────────

class ProductMediaBase(BaseModel):
    url: str = Field(..., min_length=1, max_length=500)
    type: str = Field(default="image", pattern="^(image|video)$")
    alt_text: str | None = Field(None, max_length=255)
    position: int = Field(default=0, ge=0)
    is_active: bool = Field(default=True)


# ── Admin write DTOs ───────────────────────────────────────────────────────────

class ProductMediaCreate(ProductMediaBase):
    """Create a single media item (admin)."""
    pass


class ProductMediaBulkCreate(BaseModel):
    """Create multiple media items in one request (admin)."""
    items: list[ProductMediaBase] = Field(..., min_length=1)


class ProductMediaUpdate(BaseModel):
    """Partial update (admin)."""
    url: str | None = Field(None, min_length=1, max_length=500)
    type: str | None = Field(None, pattern="^(image|video)$")
    alt_text: str | None = Field(None, max_length=255)
    position: int | None = Field(None, ge=0)
    is_active: bool | None = None


class ProductMediaReorder(BaseModel):
    """Reorder media — pass the list of media IDs in desired order."""
    ordered_ids: list[str] = Field(..., min_length=1)


# ── Response DTOs ──────────────────────────────────────────────────────────────

class ProductMediaResponse(ProductMediaBase):
    """Full media response (used in admin)."""
    id: str
    product_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProductMediaPublic(BaseModel):
    """
    Public-facing media response — hides internal fields like is_active.
    Returned when browsing products on the storefront.
    """
    id: str
    url: str
    type: str
    alt_text: str | None
    position: int

    class Config:
        from_attributes = True


class ProductMediaListResponse(BaseModel):
    """Paginated media list response."""
    data: list[ProductMediaResponse]
    total: int
    page: int = 1
    limit: int = 20
    total_pages: int = 1
