from datetime import datetime

from pydantic import BaseModel, Field


# ── Media ──────────────────────────────────────────────────────────────────────

class CategoryMediaBase(BaseModel):
    url: str = Field(..., min_length=1, max_length=500)
    alt_text: str | None = Field(None, max_length=255)
    position: int = Field(default=0, ge=0)
    is_active: bool = Field(default=True)


class CategoryMediaCreate(CategoryMediaBase):
    """Create a single media item (admin)."""
    pass


class CategoryMediaBulkCreate(BaseModel):
    """Create multiple media items in one request (admin)."""
    items: list[CategoryMediaBase] = Field(..., min_length=1)


class CategoryMediaUpdate(BaseModel):
    """Partial update (admin)."""
    url: str | None = Field(None, min_length=1, max_length=500)
    alt_text: str | None = Field(None, max_length=255)
    position: int | None = Field(None, ge=0)
    is_active: bool | None = None


class CategoryMediaReorder(BaseModel):
    """Reorder media — pass the list of media IDs in desired order."""
    ordered_ids: list[str] = Field(..., min_length=1)


class CategoryMediaResponse(CategoryMediaBase):
    id: str
    category_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CategoryMediaListResponse(BaseModel):
    """Paginated media list response."""
    data: list[CategoryMediaResponse]
    total: int
    page: int = 1
    limit: int = 20
    total_pages: int = 1


# ── Category ───────────────────────────────────────────────────────────────────

class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    slug: str = Field(..., min_length=1, max_length=100)
    title: str = Field(..., min_length=1, max_length=200)


# ── Create ─────────────────────────────────────────────────────────────────────

class CategoryCreate(CategoryBase):
    pass


class CategoryCreateResponse(CategoryBase):
    id: str

    class Config:
        from_attributes = True


# ── Read ───────────────────────────────────────────────────────────────────────

class CategoryResponse(CategoryBase):
    id: str
    created_at: datetime
    updated_at: datetime
    media: list[CategoryMediaResponse] = Field(default_factory=list)

    class Config:
        from_attributes = True


class CategoriesResponse(BaseModel):
    categories: list[CategoryResponse]
    total: int


# ── Update ─────────────────────────────────────────────────────────────────────

class CategoryUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    slug: str | None = Field(None, min_length=1, max_length=100)
    title: str | None = Field(None, min_length=1, max_length=200)
