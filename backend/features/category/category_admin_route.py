"""
Admin Category router — full CRUD.
Prefix: /api/v1/admin/categories
Access: ADMIN or USER (via admin_auth_required)
Delete guarded: blocked if category has any products.
"""
from fastapi import APIRouter, Depends, Query, status

from container import category_service
from features.category.category_schema import (
    CategoryCreate,
    CategoryCreateResponse,
    CategoryResponse,
    CategoryUpdate,
)
from features.category.category_controller import CategoryController
from features.category.category_service import CategoryService
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/categories", tags=["Admin Categories"])


def get_ctrl(svc: CategoryService = Depends(category_service)) -> CategoryController:
    return CategoryController(svc)


@router.get("")
async def admin_list_categories(
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=200),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryController = Depends(get_ctrl),
):
    """List all categories with pagination."""
    cats, total = await ctrl._svc.get_filtered(
        skip=(page - 1) * limit,
        limit=limit,
    )
    return {
        "data": [CategoryResponse.model_validate(c) for c in cats],
        "total": total,
        "page": page,
        "limit": limit,
    }


@router.get("/{category_id}", response_model=CategoryResponse)
async def admin_get_category(
    category_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryController = Depends(get_ctrl),
):
    """Get a category by ID."""
    return await ctrl.get_category(category_id)


@router.post("", response_model=CategoryCreateResponse, status_code=status.HTTP_201_CREATED)
async def admin_create_category(
    data: CategoryCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryController = Depends(get_ctrl),
):
    """Create a new category — slug auto-generated from name."""
    return await ctrl.create_category(data)


@router.put("/{category_id}", response_model=CategoryResponse)
async def admin_update_category(
    category_id: str,
    data: CategoryUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryController = Depends(get_ctrl),
):
    """Update a category — slug auto-regenerated if name changes."""
    return await ctrl.update_category(category_id, data)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_category(
    category_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryController = Depends(get_ctrl),
):
    """Delete a category — blocked if it has products (422)."""
    await ctrl.delete_category(category_id)
