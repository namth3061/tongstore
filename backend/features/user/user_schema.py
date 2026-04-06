from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, field_validator

from config.enum.enum_user import UserRole, UserStatus


class UserBase(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=1, max_length=100)
    role: UserRole = UserRole.ADMIN


# ── Create ─────────────────────────────────────────────────────────────────────

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserCreateResponse(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    role: UserRole
    status: UserStatus
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Read ───────────────────────────────────────────────────────────────────────

class UserResponse(UserBase):
    id: str
    status: UserStatus
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Update ─────────────────────────────────────────────────────────────────────

class UserUpdate(BaseModel):
    full_name: str | None = Field(None, min_length=1, max_length=100)
    password: str | None = Field(None, min_length=6)  # optional — leave blank = no change
    status: UserStatus | None = None
    role: UserRole | None = None


# ── Auth ───────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    recaptcha_token: str | None = None

    @field_validator("recaptcha_token", mode="before")
    @classmethod
    def strip_recaptcha_token(cls, v):
        if v is None:
            return None
        if isinstance(v, str):
            s = v.strip()
            return s if s else None
        return v


class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse


class RefreshRequest(BaseModel):
    refresh_token: str


class RefreshResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class MeResponse(UserResponse):
    """Response for GET /me — the authenticated customer's own profile."""
    pass


class LogoutResponse(BaseModel):
    message: str = "Đăng xuất thành công."
