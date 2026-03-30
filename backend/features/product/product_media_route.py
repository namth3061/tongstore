"""
ProductMedia public router (storefront) — list media by product.
Prefix: /api/v1/products/{product_id}/media
Public — no auth required.
"""
from fastapi import APIRouter, Depends, Query

from container import product_media_service
from features.product.product_media_controller import ProductMediaController
from features.product.product_media_service import ProductMediaService

router = APIRouter(tags=["Product Media"])


def get_ctrl(svc: ProductMediaService = Depends(product_media_service)) -> ProductMediaController:
    return ProductMediaController(svc)


@router.get("/products/{product_id}/media")
async def list_product_media(
    product_id: str,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    ctrl: ProductMediaController = Depends(get_ctrl),
):
    """
    List active media for a product (public).
    Returns only is_active=True items, ordered by position.
    """
    return await ctrl.list_media_public(product_id, page=page, limit=limit)
