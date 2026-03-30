"""
Admin Customer router — list, detail, create, update, delete customers.
Prefix: /api/v1/admin/customers
Access: ADMIN or USER (via admin_auth_required)
Delete: blocked (409) if customer has orders; hard-delete otherwise.
"""
from fastapi import APIRouter, Depends, Query, status

from container import customer_service
from features.customer.customer_schema import (
    CustomerCreate,
    CustomerCreateResponse,
    CustomerResponse,
    CustomerUpdate,
)
from features.customer.customer_controller import CustomerController
from features.customer.customer_service import CustomerService
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/customers", tags=["Admin Customers"])


def get_ctrl(svc: CustomerService = Depends(customer_service)) -> CustomerController:
    return CustomerController(svc)


@router.get("")
async def admin_list_customers(
    search: str | None = Query(None),
    cust_status: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CustomerController = Depends(get_ctrl),
):
    """List customers with search + pagination — ADMIN or USER."""
    return await ctrl.admin_list_customers(
        search=search,
        status=cust_status,
        page=page,
        limit=limit,
    )


@router.get("/{customer_id}")
async def admin_get_customer(
    customer_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CustomerController = Depends(get_ctrl),
):
    """Get customer detail with order count — ADMIN or USER."""
    return await ctrl.admin_get_customer(customer_id)


@router.post("", response_model=CustomerCreateResponse, status_code=status.HTTP_201_CREATED)
async def admin_create_customer(
    data: CustomerCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CustomerController = Depends(get_ctrl),
):
    """Create a customer account — ADMIN or USER."""
    return await ctrl.admin_create_customer(data)


@router.put("/{customer_id}", response_model=CustomerResponse)
async def admin_update_customer(
    customer_id: str,
    data: CustomerUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CustomerController = Depends(get_ctrl),
):
    """Update customer info (name, phone, address, status) — ADMIN or USER."""
    return await ctrl.admin_update_customer(customer_id, data)


@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_customer(
    customer_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CustomerController = Depends(get_ctrl),
):
    """
    Block delete (409) if customer has orders; hard-delete otherwise.
    """
    await ctrl.admin_delete_customer(customer_id)
