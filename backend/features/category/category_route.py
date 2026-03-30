"""
Category router (public storefront) — list, detail, get by slug.
Prefix: /api/v1/categories
Public — no auth required.
"""
from fastapi import APIRouter, Depends

from container import category_service
from features.category.category_schema import (
    CategoryCreate,
    CategoryCreateResponse,
    CategoryResponse,
    CategoriesResponse,
    CategoryUpdate,
)
from features.category.category_controller import CategoryController
from features.category.category_service import CategoryService

router = APIRouter(prefix="/categories", tags=["Categories"])


def get_ctrl(svc: CategoryService = Depends(category_service)) -> CategoryController:
    return CategoryController(svc)


@router.get("", response_model=CategoriesResponse)
async def list_categories(
    ctrl: CategoryController = Depends(get_ctrl),
):
    """List all active categories — public, no auth required."""
    return await ctrl.list_categories()


@router.get("/{category_id}", response_model=CategoryResponse)
async def get_category(
    category_id: str,
    ctrl: CategoryController = Depends(get_ctrl),
):
    """Get a category by ID — public."""
    return await ctrl.get_category(category_id)


@router.get("/slug/{slug}", response_model=CategoryResponse)
async def get_category_by_slug(
    slug: str,
    ctrl: CategoryController = Depends(get_ctrl),
):
    """Get a category by slug — public."""
    return await ctrl.get_by_slug(slug)