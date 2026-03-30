"""
Admin Inventory router — stock list, adjust, history.
Prefix: /api/v1/admin/inventory
Access: ADMIN or USER (via admin_auth_required)
"""
from fastapi import APIRouter, Depends, Query

from config.db import get_db
from features.inventory.inventory_repo import InventoryRepo
from features.inventory.inventory_service import InventoryService
from features.inventory.inventory_controller import InventoryController
from features.inventory.inventory_schema import InventoryAdjustRequest
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/inventory", tags=["Admin Inventory"])


async def inventory_svc(db=Depends(get_db)) -> InventoryService:
    return InventoryService(InventoryRepo(db))


def get_ctrl(svc: InventoryService = Depends(inventory_svc)) -> InventoryController:
    return InventoryController(svc)


@router.get("")
async def admin_list_inventory(
    low_stock: bool | None = Query(None),
    category_id: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: InventoryController = Depends(get_ctrl),
):
    """
    List products with current stock for the inventory page.
    Use ?low_stock=true to filter only low-stock products.
    """
    return await ctrl.list_inventory(
        low_stock=low_stock,
        category_id=category_id,
        search=search,
        page=page,
        limit=limit,
    )


@router.post("/{product_id}/adjust")
async def admin_adjust_stock(
    product_id: str,
    data: InventoryAdjustRequest,
    current: CurrentAdmin = Depends(admin_auth_required),
    ctrl: InventoryController = Depends(get_ctrl),
):
    """
    Adjust stock for a product.
    Types: IMPORT (+stock), EXPORT (-stock, floored at 0), CORRECTION (absolute).
    """
    return await ctrl.adjust_stock(product_id, current.user_id, data)


@router.get("/{product_id}/history")
async def admin_stock_history(
    product_id: str,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: InventoryController = Depends(get_ctrl),
):
    """Stock adjustment history for a specific product."""
    return await ctrl.get_history(product_id, page, limit)
