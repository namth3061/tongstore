"""
UserController — thin layer between router and service.
"""
from fastapi import HTTPException, status

from core.basecontroller import BaseController
from features.user.user_schema import (
    UserCreate,
    UserCreateResponse,
    UserResponse,
    UserUpdate,
    LoginRequest,
    LoginResponse,
    MeResponse,
    LogoutResponse,
    RefreshRequest,
    RefreshResponse,
)
from features.user.user_service import UserService
from core.auth import CurrentCustomer

# Thông báo lỗi trả về API — theo docs §9.7 (tiếng Việt cho người dùng cuối)
_USER_NOT_FOUND = "Người dùng không tồn tại."


class UserController(BaseController[UserService]):
    """Exposes user-related operations to the router."""

    def __init__(self, service: UserService):
        super().__init__(service)
        self._svc: UserService = service

    # ── Auth ───────────────────────────────────────────────────────────────────

    async def register(self, data: UserCreate) -> UserCreateResponse:
        try:
            user = await self._svc.create_user(data, raw_password=data.password)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        return UserCreateResponse.model_validate(user)

    async def login(self, credentials: LoginRequest) -> LoginResponse:
        result = await self._svc.login(credentials.email, credentials.password)
        if result is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email hoặc mật khẩu không đúng.",
            )
        user, access_token, refresh_token = result
        return LoginResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            user=UserResponse.model_validate(user),
        )

    async def refresh(self, data: RefreshRequest) -> RefreshResponse:
        """Rotate access token using a valid refresh token."""
        from core.jwt import decode_refresh_token
        user_id = decode_refresh_token(data.refresh_token)
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token không hợp lệ hoặc đã hết hạn.",
            )
        result = await self._svc.refresh(user_id, data.refresh_token)
        if result is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token đã bị thu hồi.",
            )
        new_access, new_refresh = result
        return RefreshResponse(
            access_token=new_access,
            refresh_token=new_refresh,
        )

    async def logout(self, current: CurrentCustomer) -> LogoutResponse:
        await self._svc.logout(current.user_id)
        return LogoutResponse()

    async def me(self, current: CurrentCustomer) -> MeResponse:
        """Return the authenticated customer's own profile."""
        return MeResponse.model_validate(current.customer)

    # ── Admin / shared ─────────────────────────────────────────────────────────

    async def get_user(self, id: str) -> UserResponse:
        user = await self._svc.get_by_id(id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=_USER_NOT_FOUND)
        return UserResponse.model_validate(user)

    async def list_users(self, skip: int = 0, limit: int = 100) -> list[UserResponse]:
        users = await self._svc.get_all(skip=skip, limit=limit)
        return [UserResponse.model_validate(u) for u in users]

    async def update_user(self, id: str, data: UserUpdate) -> UserResponse:
        # Handle optional password separately (must be hashed)
        if data.password is not None:
            user = await self._svc.update_user_password(id, data.password)
            if not user:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=_USER_NOT_FOUND)
        # Update remaining fields (exclude password)
        payload = data.model_dump(exclude_unset=True, exclude={"password"})
        if payload:
            # Do not pass full `data` — it still contains plaintext `password` and would overwrite the hash.
            user = await self._svc.update_user(id, UserUpdate(**payload))
            if not user:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=_USER_NOT_FOUND)
        else:
            user = await self._svc.get_by_id(id)
            if not user:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=_USER_NOT_FOUND)
        return UserResponse.model_validate(user)

    # ── Admin user management ─────────────────────────────────────────────────

    async def admin_list_users(
        self,
        search: str | None = None,
        role: str | None = None,
        status: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> dict:
        skip = (page - 1) * limit
        users, total = await self._svc.get_filtered(
            search=search, role=role, status=status, skip=skip, limit=limit
        )
        return {
            "data": [UserResponse.model_validate(u) for u in users],
            "total": total,
            "page": page,
            "limit": limit,
        }

    async def deactivate_user(self, id: str) -> None:
        """Soft-deactivate a user by setting status=INACTIVE."""
        user = await self._svc.deactivate_user(id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=_USER_NOT_FOUND)
