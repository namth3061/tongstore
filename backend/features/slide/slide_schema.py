from datetime import datetime

from pydantic import BaseModel, Field


# ── Base ─────────────────────────────────────────────────────────────────────────

class SlideBase(BaseModel):
    image: str = Field(..., min_length=1, max_length=500)
    title: str = Field(..., min_length=1, max_length=200)
    subtitle: str = Field(..., min_length=1, max_length=500)
    cta: str = Field(default="", max_length=100)
    is_active: bool = Field(default=True)
    sort_order: int = Field(default=0)


# ── Create ─────────────────────────────────────────────────────────────────────

class SlideCreate(SlideBase):
    pass


class SlideCreateResponse(SlideBase):
    id: str

    class Config:
        from_attributes = True


# ── Read ───────────────────────────────────────────────────────────────────────

class SlideResponse(SlideBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SlidesResponse(BaseModel):
    slides: list[SlideResponse]


class SlidesPublicResponse(BaseModel):
    slides: list[SlideResponse]


# ── Update ─────────────────────────────────────────────────────────────────────

class SlideUpdate(BaseModel):
    image: str | None = Field(None, min_length=1, max_length=500)
    title: str | None = Field(None, min_length=1, max_length=200)
    subtitle: str | None = Field(None, min_length=1, max_length=500)
    cta: str | None = Field(None, max_length=100)
    is_active: bool | None = None
    sort_order: int | None = None
