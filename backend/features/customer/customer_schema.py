from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, field_validator

from config.enum.enum_user import UserRole, UserStatus


# ── Base ───────────────────────────────────────────────────────────────────────

class CustomerBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)
    phone: str = Field(..., min_length=9, max_length=20)
    email: EmailStr | None = None
    role: UserRole = UserRole.USER


# ── Create ─────────────────────────────────────────────────────────────────────

class CustomerCreate(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)
    phone: str = Field(..., min_length=9, max_length=20)
    password: str = Field(..., min_length=6)
    email: EmailStr | None = None
    address: str | None = Field(None, max_length=500)
    role: UserRole = UserRole.USER


class CustomerCreateResponse(BaseModel):
    id: str
    phone: str
    full_name: str
    role: UserRole
    email: EmailStr | None = None

    class Config:
        from_attributes = True


# ── Read ───────────────────────────────────────────────────────────────────────

class CustomerResponse(CustomerBase):
    id: str
    status: UserStatus
    created_at: datetime
    updated_at: datetime
    address: str | None = None

    class Config:
        from_attributes = True


# ── Update ─────────────────────────────────────────────────────────────────────

class CustomerUpdate(BaseModel):
    full_name: str | None = Field(None, min_length=1, max_length=100)
    phone: str | None = Field(None, min_length=9, max_length=20)
    email: EmailStr | None = None
    address: str | None = Field(None, max_length=500)
    province:  str | None = Field(None, max_length=100)
    district:  str | None = Field(None, max_length=100)
    ward:      str | None = Field(None, max_length=100)
    status: UserStatus | None = Field(None)


class CustomerDetailResponse(CustomerResponse):
    """Admin detail — includes order count."""
    order_count: int = 0


# ── Auth ───────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    phone: str = Field(..., min_length=9, max_length=20)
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
    user: CustomerResponse


class MeUpdate(BaseModel):
    """Schema for PUT /customers/me — update own profile."""
    full_name: str | None = Field(None, min_length=1, max_length=100)
    phone:     str | None = Field(None, min_length=9, max_length=20)
    email:     EmailStr | None = None
    street:    str | None = Field(None, max_length=500)
    province:  str | None = Field(None, max_length=100)
    district:  str | None = Field(None, max_length=100)
    ward:      str | None = Field(None, max_length=100)


class MeResponse(CustomerResponse):
    """Response for GET /customers/me — the authenticated customer's own profile."""
    province:  str | None = None
    district:  str | None = None
    ward:      str | None = None

    class Config:
        from_attributes = True


class LogoutResponse(BaseModel):
    message: str = "Đăng xuất thành công."


class RefreshRequest(BaseModel):
    refresh_token: str


class RefreshResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


# ── Forgot / Reset Password ────────────────────────────────────────────────────

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ForgotPasswordResponse(BaseModel):
    message: str = "Đã gửi liên kết khôi phục mật khẩu đến email của bạn."


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=6)


class ResetPasswordResponse(BaseModel):
    message: str = "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay."


# ── Google OAuth ────────────────────────────────────────────────────────────────

class GoogleOAuthRequest(BaseModel):
    """Exchange Google authorization code for TongStore tokens."""
    code: str = Field(..., min_length=1, description="Authorization code from Google")
    redirect_uri: str = Field(..., description="Must match the one used in the redirect")


class GoogleOAuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: CustomerResponse
    is_new_user: bool = False  # True if a new customer account was created during OAuth
