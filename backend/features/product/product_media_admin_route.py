"""
Admin ProductMedia router — full CRUD + reorder.
Prefix: /api/v1/admin/products/{product_id}/media
Access: ADMIN (via admin_auth_required)
"""
from fastapi import APIRouter, Depends, Query, status

from container import product_media_service
from features.product.product_media_schema import (
    ProductMediaCreate,
    ProductMediaUpdate,
    ProductMediaBulkCreate,
    ProductMediaReorder,
)
from features.product.product_media_controller import ProductMediaController
from features.product.product_media_service import ProductMediaService
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/products", tags=["Admin Product Media"])


def get_ctrl(
    svc: ProductMediaService = Depends(product_media_service),
) -> ProductMediaController:
    return ProductMediaController(svc)


# ── Read ────────────────────────────────────────────────────────────────────────

@router.get("/{product_id}/media")
async def admin_list_media(
    product_id: str,
    active_only: bool = Query(False),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductMediaController = Depends(get_ctrl),
):
    """List all media for a product (admin — includes inactive)."""
    return await ctrl.list_media(
        product_id, active_only=active_only, page=page, limit=limit
    )


@router.get("/{product_id}/media/{media_id}")
async def admin_get_media(
    product_id: str,
    media_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductMediaController = Depends(get_ctrl),
):
    """Get a single media item."""
    media = await ctrl.get_media(media_id)
    if media["product_id"] != product_id:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Không tìm thấy media cho sản phẩm này")
    return media


# ── Write ───────────────────────────────────────────────────────────────────────

@router.post(
    "/{product_id}/media",
    status_code=status.HTTP_201_CREATED,
)
async def admin_create_media(
    product_id: str,
    data: ProductMediaCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductMediaController = Depends(get_ctrl),
):
    """Create a single media item for a product."""
    return await ctrl.create_media(product_id, data)


@router.post(
    "/{product_id}/media/bulk",
    status_code=status.HTTP_201_CREATED,
)
async def admin_create_media_bulk(
    product_id: str,
    data: ProductMediaBulkCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductMediaController = Depends(get_ctrl),
):
    """Bulk-create multiple media items for a product."""
    return await ctrl.create_media_bulk(product_id, data)


@router.patch("/{product_id}/media/{media_id}")
async def admin_update_media(
    product_id: str,
    media_id: str,
    data: ProductMediaUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductMediaController = Depends(get_ctrl),
):
    """Update a media item (partial update)."""
    media = await ctrl.get_media(media_id)
    if media["product_id"] != product_id:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Không tìm thấy media cho sản phẩm này")
    return await ctrl.update_media(media_id, data)


@router.delete("/{product_id}/media/{media_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_media(
    product_id: str,
    media_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductMediaController = Depends(get_ctrl),
):
    """Delete a media item."""
    media = await ctrl.get_media(media_id)
    if media["product_id"] != product_id:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Không tìm thấy media cho sản phẩm này")
    await ctrl.delete_media(media_id)


# ── Reorder ─────────────────────────────────────────────────────────────────────

@router.put("/{product_id}/media/reorder")
async def admin_reorder_media(
    product_id: str,
    data: ProductMediaReorder,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: ProductMediaController = Depends(get_ctrl),
):
    """Reorder media items for a product. Pass ordered list of media IDs."""
    return await ctrl.reorder_media(product_id, data)
