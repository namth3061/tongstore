"""Pydantic schemas for Settings."""
from datetime import datetime

from pydantic import BaseModel, Field


# ── Base ──────────────────────────────────────────────────────────────────────

class SettingsBase(BaseModel):
    key: str = Field(..., min_length=1, max_length=100)
    value: str | None = Field(None, max_length=10000)
    description: str | None = Field(None, max_length=500)
    group: str = Field(default="general", max_length=50)
    is_active: bool = Field(default=True)


# ── Upsert (create or update) ─────────────────────────────────────────────────

class SettingsUpsert(BaseModel):
    """
    Payload for upsert — PUT /admin/settings/{key}.
    `key` is taken from the URL path, not the body.
    All fields are optional so partial updates are supported.
    """
    value: str | None = Field(None, max_length=10000)
    description: str | None = Field(None, max_length=500)
    group: str = Field(default="general", max_length=50)
    is_active: bool = Field(default=True)


# ── Response ─────────────────────────────────────────────────────────────────

class SettingsResponse(SettingsBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SettingsListResponse(BaseModel):
    data: list[SettingsResponse]
    total: int
    page: int
    limit: int


class SettingsGroupResponse(BaseModel):
    """All settings under a specific group."""
    group: str
    data: list[SettingsResponse]
