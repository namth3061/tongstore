"""
Admin Product router — list, detail, create, update, delete + ProductUnit management.
Prefix: /api/v1/admin/products
Access: ADMIN or USER (via admin_auth_required)
Delete guarded: blocked if product is referenced by any OrderItem.
"""
from fastapi import APIRouter, Depends, Query, status

from container import product_service
from features.product.product_schema import (
    ProductCreate,
    ProductUpdate,
    ProductUnitInput,
    ProductUnitUpdate,
)
from features.product.product_controller import ProductController
from features.product.product_service import ProductService
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/products", tags=["Admin Products"])


def get_ctrl(svc: ProductService = Depends(product_service)) -> ProductController:
    return ProductController(svc)


@router.get("")
async def admin_list_products(
    category_id: str | None = Query(None),
    search: str | None = Query(None),
    brand: str | None = Query(None),
    price_min: int | None = Query(None, ge=0),
    price_max: int | None = Query(None, ge=0),
    sort: str | None = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """Admin list — returns full product_units with unit_name for each product."""
    return await ctrl.list_products_admin(
        category_id=category_id,
        search=search,
        brand=brand,
        price_min=price_min,
        price_max=price_max,
        sort=sort,
        page=page,
        page_size=limit,
    )


@router.get("/delete-check")
async def admin_check_product_delete(
    product_id: str = Query(...),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """Return whether a product can be safely deleted."""
    return await ctrl.admin_delete_check(product_id)


@router.get("/{product_id}")
async def admin_get_product(
    product_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """Admin detail — includes cost_price, product_units, sell_price."""
    return await ctrl.get_product_admin(product_id)


@router.post("", status_code=status.HTTP_201_CREATED)
async def admin_create_product(
    data: ProductCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """Create a product — slug auto-generated from name."""
    return await ctrl.create_product(data)


@router.patch("/{product_id}")
async def admin_update_product(
    product_id: str,
    data: ProductUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """Update a product — slug auto-regenerated if name changes."""
    return await ctrl.update_product(product_id, data)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_product(
    product_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """
    Delete a product — blocked if referenced by any OrderItem.
    Returns 422 with DELETE_BLOCKED error.
    """
    check = await ctrl.admin_delete_check(product_id)
    if not check["can_delete"]:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Sản phẩm đang được tham chiếu bởi đơn hàng hiện có nên không thể xóa",
        )
    await ctrl.delete_product(product_id)


# ── ProductUnit management ─────────────────────────────────────────────────────

@router.post("/{product_id}/units", status_code=status.HTTP_201_CREATED)
async def admin_add_product_unit(
    product_id: str,
    data: ProductUnitInput,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """Add a ProductUnit mapping to a product."""
    return await ctrl.add_product_unit(product_id, data)


@router.put("/{product_id}/units/{unit_id}")
async def admin_update_product_unit(
    product_id: str,
    unit_id: str,
    data: ProductUnitUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """Update a ProductUnit mapping (quantity_per_unit, is_default)."""
    return await ctrl.update_product_unit(product_id, unit_id, data)


@router.delete("/{product_id}/units/{unit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_product_unit(
    product_id: str,
    unit_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductController = Depends(get_ctrl),
):
    """Remove a ProductUnit mapping from a product."""
    await ctrl.delete_product_unit(product_id, unit_id)
