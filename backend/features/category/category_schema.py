from datetime import datetime

from pydantic import BaseModel, Field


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
