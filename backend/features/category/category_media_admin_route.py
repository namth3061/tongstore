"""
Admin CategoryMedia router — full CRUD + reorder.
Prefix: /api/v1/admin/categories/{category_id}/media
Access: ADMIN (via admin_auth_required)
"""
from fastapi import APIRouter, Depends, Query, status

from container import category_media_service
from core.auth_admin import admin_auth_required, CurrentAdmin
from features.category.category_media_controller import CategoryMediaController
from features.category.category_media_service import CategoryMediaService
from features.category.category_schema import (
    CategoryMediaBulkCreate,
    CategoryMediaCreate,
    CategoryMediaListResponse,
    CategoryMediaReorder,
    CategoryMediaResponse,
    CategoryMediaUpdate,
)

router = APIRouter(prefix="/admin/categories", tags=["Admin Category Media"])


def get_ctrl(
    svc: CategoryMediaService = Depends(category_media_service),
) -> CategoryMediaController:
    return CategoryMediaController(svc)


@router.get("/{category_id}/media", response_model=CategoryMediaListResponse)
async def admin_list_media(
    category_id: str,
    active_only: bool = Query(False),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryMediaController = Depends(get_ctrl),
):
    """List all media for a category (includes inactive unless active_only)."""
    return await ctrl.list_media(category_id, active_only=active_only, page=page, limit=limit)


@router.get("/{category_id}/media/{media_id}", response_model=CategoryMediaResponse)
async def admin_get_media(
    category_id: str,
    media_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryMediaController = Depends(get_ctrl),
):
    """Get a single media item."""
    return await ctrl.get_media(category_id, media_id)


@router.post(
    "/{category_id}/media",
    response_model=CategoryMediaResponse,
    status_code=status.HTTP_201_CREATED,
)
async def admin_create_media(
    category_id: str,
    data: CategoryMediaCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryMediaController = Depends(get_ctrl),
):
    """Create a single media item for a category."""
    return await ctrl.create_media(category_id, data)


@router.post(
    "/{category_id}/media/bulk",
    response_model=list[CategoryMediaResponse],
    status_code=status.HTTP_201_CREATED,
)
async def admin_create_media_bulk(
    category_id: str,
    data: CategoryMediaBulkCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryMediaController = Depends(get_ctrl),
):
    """Bulk-create multiple media items for a category."""
    return await ctrl.create_media_bulk(category_id, data)


@router.patch("/{category_id}/media/{media_id}", response_model=CategoryMediaResponse)
async def admin_update_media(
    category_id: str,
    media_id: str,
    data: CategoryMediaUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryMediaController = Depends(get_ctrl),
):
    """Update a media item (partial update)."""
    return await ctrl.update_media(category_id, media_id, data)


@router.delete("/{category_id}/media/{media_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_media(
    category_id: str,
    media_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryMediaController = Depends(get_ctrl),
):
    """Delete a media item."""
    await ctrl.delete_media(category_id, media_id)


@router.put("/{category_id}/media/reorder")
async def admin_reorder_media(
    category_id: str,
    data: CategoryMediaReorder,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: CategoryMediaController = Depends(get_ctrl),
):
    """Reorder media items for a category. Pass ordered list of media IDs."""
    return await ctrl.reorder_media(category_id, data)
