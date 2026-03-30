"""
Unit Pydantic schemas.
"""
from datetime import datetime

from pydantic import BaseModel, Field


# ── Base ───────────────────────────────────────────────────────────────────────

class UnitBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    type: str = Field(default="default", pattern="^(default|custom)$")


# ── Create ─────────────────────────────────────────────────────────────────────

class UnitCreate(UnitBase):
    pass


# ── Read ───────────────────────────────────────────────────────────────────────

class UnitResponse(UnitBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Update ─────────────────────────────────────────────────────────────────────

class UnitUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=50)
    type: str | None = Field(None, pattern="^(default|custom)$")
