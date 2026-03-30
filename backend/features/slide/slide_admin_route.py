"""
Admin Slide router — full CRUD.
Prefix: /api/v1/admin/slides
Access: ADMIN or USER (via admin_auth_required)
"""
from fastapi import APIRouter, Depends, Query, status

from container import slide_service
from core.auth_admin import admin_auth_required, CurrentAdmin
from features.slide.slide_controller import SlideController
from features.slide.slide_schema import (
    SlideCreate,
    SlideCreateResponse,
    SlideResponse,
    SlideUpdate,
)
from features.slide.slide_service import SlideService

router = APIRouter(prefix="/admin/slides", tags=["Admin Slides"])


def get_ctrl(svc: SlideService = Depends(slide_service)) -> SlideController:
    return SlideController(svc)


@router.get("")
async def admin_list_slides(
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=200),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SlideController = Depends(get_ctrl),
):
    """List all slides with pagination."""
    slides, total = await ctrl.list_slides(skip=(page - 1) * limit, limit=limit)
    return {
        "data": [SlideResponse.model_validate(s) for s in slides],
        "total": total,
        "page": page,
        "limit": limit,
    }


@router.get("/{slide_id}", response_model=SlideResponse)
async def admin_get_slide(
    slide_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SlideController = Depends(get_ctrl),
):
    """Get a slide by ID."""
    return await ctrl.get_slide(slide_id)


@router.post("", response_model=SlideCreateResponse, status_code=status.HTTP_201_CREATED)
async def admin_create_slide(
    data: SlideCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SlideController = Depends(get_ctrl),
):
    """Create a new slide."""
    return await ctrl.create_slide(data)


@router.put("/{slide_id}", response_model=SlideResponse)
async def admin_update_slide(
    slide_id: str,
    data: SlideUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SlideController = Depends(get_ctrl),
):
    """Update a slide — all fields optional."""
    return await ctrl.update_slide(slide_id, data)


@router.delete("/{slide_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_slide(
    slide_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SlideController = Depends(get_ctrl),
):
    """Delete a slide."""
    await ctrl.delete_slide(slide_id)
