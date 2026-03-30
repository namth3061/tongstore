"""
Customer auth routes — all endpoints that require authentication.
Prefix: /api/v1/customers
Protected by: auth_required
"""
from fastapi import APIRouter, Depends

from container import customer_service
from core.route_utils import get_controller
from core.auth import auth_required, CurrentCustomer
from features.customer.customer_schema import (
    MeResponse,
    MeUpdate,
    LogoutResponse,
    RefreshRequest,
    RefreshResponse,
    LoginResponse,
)
from features.customer.customer_controller import CustomerController
from features.customer.customer_service import CustomerService

router = APIRouter(prefix="/customers", tags=["Customers — Auth"])


@router.post("/refresh", response_model=RefreshResponse)
async def customer_refresh(
    data: RefreshRequest,
    svc: CustomerService = Depends(customer_service),
):
    """Rotate access token using a valid refresh token."""
    from core.jwt import decode_refresh_token
    user_id = decode_refresh_token(data.refresh_token)
    if user_id is None:
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=401,
            content={"detail": "Invalid or expired refresh token"},
        )
    result = await svc.refresh(user_id, data.refresh_token)
    if result is None:
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=401,
            content={"detail": "Refresh token has been revoked"},
        )
    new_access, new_refresh = result
    return RefreshResponse(
        access_token=new_access,
        refresh_token=new_refresh,
    )


@router.get("/me", response_model=MeResponse)
async def get_me(
    current: CurrentCustomer = Depends(auth_required),
    svc: CustomerService = Depends(customer_service),
):
    ctrl = CustomerController(svc)
    return await ctrl.me(current)


@router.put("/me", response_model=MeResponse)
async def update_me(
    data: MeUpdate,
    current: CurrentCustomer = Depends(auth_required),
    svc: CustomerService = Depends(customer_service),
):
    """Update own profile info."""
    ctrl = CustomerController(svc)
    return await ctrl.update_me(current, data)


@router.post("/logout", response_model=LogoutResponse)
async def logout(
    current: CurrentCustomer = Depends(auth_required),
    svc: CustomerService = Depends(customer_service),
):
    ctrl = CustomerController(svc)
    return await ctrl.logout(current)
