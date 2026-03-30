"""
User router — wires endpoints to controller.
"""
from fastapi import APIRouter, Depends

from container import user_service
from features.user.user_schema import (
    UserResponse,
    UserUpdate,
    LoginRequest,
    LoginResponse,
    MeResponse,
    LogoutResponse,
)
from features.user.user_controller import UserController
from features.user.user_service import UserService
from core.auth import auth_required, CurrentCustomer

router = APIRouter(prefix="/api/users", tags=["Users"])


# ── Public ───────────────────────────────────────────────────────────────────

@router.post("/login", response_model=LoginResponse)
async def login(credentials: LoginRequest, svc: UserService = Depends(user_service)):
    ctrl = UserController(svc)
    return await ctrl.login(credentials)


# ── Auth-required ─────────────────────────────────────────────────────────────

@router.get("/me", response_model=MeResponse)
async def get_me(
    current: CurrentCustomer = Depends(auth_required),
    svc: UserService = Depends(user_service),
):
    ctrl = UserController(svc)
    return await ctrl.me(current)


@router.post("/logout", response_model=LogoutResponse)
async def logout(
    current: CurrentCustomer = Depends(auth_required),
    svc: UserService = Depends(user_service),
):
    ctrl = UserController(svc)
    return await ctrl.logout(current)


# ── Admin / shared ────────────────────────────────────────────────────────────

@router.get("", response_model=list[UserResponse])
async def list_users(svc: UserService = Depends(user_service), skip: int = 0, limit: int = 100):
    ctrl = UserController(svc)
    return await ctrl.list_users(skip=skip, limit=limit)


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(user_id: str, svc: UserService = Depends(user_service)):
    ctrl = UserController(svc)
    return await ctrl.get_user(user_id)


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, data: UserUpdate, svc: UserService = Depends(user_service)):
    ctrl = UserController(svc)
    return await ctrl.update_user(user_id, data)
