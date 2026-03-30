"""
Admin Auth router — public login + protected /me, /refresh, /logout.
Prefix: /api/v1/admin/auth

All admin/staff routes use admin_auth_required (looks up from users table).
"""
from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse

from container import user_service
from features.user.user_schema import (
    LoginRequest,
    LoginResponse,
    RefreshRequest,
    RefreshResponse,
    LogoutResponse,
    UserResponse,
)
from features.user.user_service import UserService
from features.user.user_controller import UserController
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/auth", tags=["Admin Auth"])


# ── Public ─────────────────────────────────────────────────────────────────────

@router.post("/login", response_model=LoginResponse)
async def admin_login(
    credentials: LoginRequest,
    svc: UserService = Depends(user_service),
):
    """
    Admin/staff login.
    Returns access_token + refresh_token only if role == ADMIN.
    """
    from core.recaptcha import verify_recaptcha

    # reCAPTCHA verification (skipped when DEBUG=true)
    if credentials.recaptcha_token:
        valid = await verify_recaptcha(credentials.recaptcha_token, action="admin_login")
        if not valid:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={"detail": "Xác minh reCAPTCHA thất bại."},
            )

    result = await svc.login(credentials.email, credentials.password)
    if result is None:
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"detail": "Email hoặc mật khẩu không đúng."},
        )

    user, access_token, refresh_token = result

    if user.role.value != "admin":
        return JSONResponse(
            status_code=status.HTTP_403_FORBIDDEN,
            content={"detail": "Truy cập bị từ chối. Chỉ tài khoản quản trị viên."},
        )

    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserResponse.model_validate(user),
    )


# ── Protected ────────────────────────────────────────────────────────────────

@router.post("/refresh", response_model=RefreshResponse)
async def admin_refresh(
    data: RefreshRequest,
    svc: UserService = Depends(user_service),
):
    """
    Rotate access token using a valid refresh token.
    Both new access + refresh tokens are returned.
    """
    from core.jwt import decode_refresh_token
    user_id = decode_refresh_token(data.refresh_token)
    if user_id is None:
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"detail": "Refresh token không hợp lệ hoặc đã hết hạn."},
        )
    result = await svc.refresh(user_id, data.refresh_token)
    if result is None:
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"detail": "Refresh token đã bị thu hồi."},
        )
    new_access, new_refresh = result
    return RefreshResponse(
        access_token=new_access,
        refresh_token=new_refresh,
    )


@router.post("/logout", response_model=LogoutResponse)
async def admin_logout(
    current: CurrentAdmin = Depends(admin_auth_required),
    svc: UserService = Depends(user_service),
):
    await svc.logout(current.user_id)
    return LogoutResponse()


@router.get("/me", response_model=UserResponse)
async def admin_me(
    current: CurrentAdmin = Depends(admin_auth_required),
):
    """Return the authenticated admin's own profile."""
    return UserResponse.model_validate(current.user)
