"""
Storefront current customer — GET/PUT /api/v1/me
Same behavior as /api/v1/customers/me; shorter path for BFF / public clients.
"""
from fastapi import APIRouter, Depends

from container import customer_service
from core.auth import auth_required, CurrentCustomer
from features.customer.customer_schema import MeResponse, MeUpdate
from features.customer.customer_controller import CustomerController
from features.customer.customer_service import CustomerService

router = APIRouter(tags=["Storefront — Me"])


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
    ctrl = CustomerController(svc)
    return await ctrl.update_me(current, data)
