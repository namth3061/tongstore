"""
Admin User Management router — list, create, get, update, delete internal staff users.
Prefix: /api/v1/admin/users
Access: ADMIN only (via admin_only guard)
"""
from fastapi import APIRouter, Depends, Query, status

from container import user_service
from features.user.user_schema import (
    UserCreate,
    UserCreateResponse,
    UserResponse,
    UserUpdate,
)
from features.user.user_service import UserService
from features.user.user_controller import UserController
from core.auth_admin import admin_only, CurrentAdmin

router = APIRouter(prefix="/admin/users", tags=["Admin Users"])


def get_ctrl(svc: UserService = Depends(user_service)) -> UserController:
    return UserController(svc)


@router.get("")
async def admin_list_users(
    search: str | None = Query(None),
    role: str | None = Query(None, alias="role"),
    user_status: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _: CurrentAdmin = Depends(admin_only),
    svc: UserService = Depends(user_service),
):
    """List all staff users — ADMIN only."""
    ctrl = UserController(svc)
    return await ctrl.admin_list_users(
        search=search,
        role=role,
        status=user_status,
        page=page,
        limit=limit,
    )


@router.post("", response_model=UserCreateResponse, status_code=status.HTTP_201_CREATED)
async def admin_create_user(
    data: UserCreate,
    _: CurrentAdmin = Depends(admin_only),
    svc: UserService = Depends(user_service),
):
    """Create a new staff user — ADMIN only."""
    ctrl = UserController(svc)
    return await ctrl.register(data)


@router.get("/{user_id}", response_model=UserResponse)
async def admin_get_user(
    user_id: str,
    _: CurrentAdmin = Depends(admin_only),
    svc: UserService = Depends(user_service),
):
    """Get a staff user by ID — ADMIN only."""
    ctrl = UserController(svc)
    return await ctrl.get_user(user_id)


@router.put("/{user_id}", response_model=UserResponse)
async def admin_update_user(
    user_id: str,
    data: UserUpdate,
    _: CurrentAdmin = Depends(admin_only),
    svc: UserService = Depends(user_service),
):
    """Update a staff user (including password) — ADMIN only."""
    ctrl = UserController(svc)
    return await ctrl.update_user(user_id, data)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_user(
    user_id: str,
    _: CurrentAdmin = Depends(admin_only),
    svc: UserService = Depends(user_service),
):
    """Soft-delete / deactivate a staff user — ADMIN only."""
    ctrl = UserController(svc)
    await ctrl.deactivate_user(user_id)
