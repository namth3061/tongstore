"""
Product router (public storefront) — list, detail by slug.
Prefix: /api/v1/products
Public — no auth required for list/detail.
"""
from fastapi import APIRouter, Depends, Query

from container import product_service
from features.product.product_schema import ProductCreate, ProductUpdate
from features.product.product_controller import ProductController
from features.product.product_service import ProductService

router = APIRouter(prefix="/products", tags=["Products"])


def get_ctrl(svc: ProductService = Depends(product_service)) -> ProductController:
    return ProductController(svc)


@router.get("")
async def list_products(
    category_id: str | None = Query(None, description="Filter by category_id"),
    search: str | None = Query(None, description="Search by name or brand"),
    brand: str | None = Query(None, description="Filter by brand"),
    price_min: int | None = Query(None, ge=0, description="Min price in VND"),
    price_max: int | None = Query(None, ge=0, description="Max price in VND"),
    sort: str | None = Query(None, description="price_asc | price_desc | name_asc | newest"),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    ctrl: ProductController = Depends(get_ctrl),
):
    """
    List products for the storefront.
    Public — no authentication required.
    """
    return await ctrl.list_products(
        category_id=category_id,
        search=search,
        brand=brand,
        price_min=price_min,
        price_max=price_max,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/category/{category_slug}")
async def get_products_by_category(
    category_slug: str,
    sort: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    ctrl: ProductController = Depends(get_ctrl),
):
    """List products by category slug (public)."""
    from features.category.category_service import CategoryService
    from features.category.category_repo import CategoryRepo
    from config.db import get_db
    async for db in get_db():
        cat_svc = CategoryService(CategoryRepo(db))
        cat = await cat_svc.get_by_slug(category_slug)
        if not cat:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Không tìm thấy danh mục")
        return await ctrl.list_products(
            category_id=cat.id,
            sort=sort,
            page=page,
            page_size=page_size,
        )


@router.get("/{slug}")
async def get_product_by_slug(
    slug: str,
    ctrl: ProductController = Depends(get_ctrl),
):
    """Get a product by slug (public)."""
    return await ctrl.get_product_by_slug(slug)


@router.get("/{product_id}/related")
async def get_related_products(
    product_id: str,
    limit: int = Query(20, ge=1, le=50),
    ctrl: ProductController = Depends(get_ctrl),
):
    """
    Get related products (same category, excluding current product).
    Defaults to 20 products, max 50.
    """
    return await ctrl.get_related(product_id, limit)
