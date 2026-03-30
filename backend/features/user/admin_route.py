"""
Admin auth router — public admin login.
Prefix: /api/admin
"""
from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse

from container import user_service
from features.user.user_schema import LoginRequest, LoginResponse, UserResponse
from features.user.user_service import UserService
from core.recaptcha import verify_recaptcha


router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.post("/login", response_model=LoginResponse)
async def admin_login(
    credentials: LoginRequest,
    svc: UserService = Depends(user_service),
):
    # Verify reCAPTCHA token (skipped when DEBUG=true)
    valid = await verify_recaptcha(credentials.recaptcha_token, action="admin_login")
    if not valid:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"detail": "Xác minh reCAPTCHA thất bại."},
        )

    # Authenticate user
    result = await svc.login(credentials.email, credentials.password)
    if result is None:
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"detail": "Email hoặc mật khẩu không đúng."},
        )

    user, access_token, refresh_token = result

    # Only allow ADMIN role
    if user.role.value != "admin":
        return JSONResponse(
            status_code=status.HTTP_403_FORBIDDEN,
            content={"detail": "Truy cập bị từ chối. Chỉ tài khoản quản trị viên."},
        )

    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )
