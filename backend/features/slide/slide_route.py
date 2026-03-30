"""
Slide router (public storefront) — active slides for the hero slider.
Prefix: /api/v1/slides
Public — no auth required.
"""
from fastapi import APIRouter, Depends

from container import slide_service
from features.slide.slide_controller import SlideController
from features.slide.slide_schema import SlidesPublicResponse
from features.slide.slide_service import SlideService

router = APIRouter(prefix="/slides", tags=["Slides"])


def get_ctrl(svc: SlideService = Depends(slide_service)) -> SlideController:
    return SlideController(svc)


@router.get("", response_model=SlidesPublicResponse)
async def list_active_slides(
    ctrl: SlideController = Depends(get_ctrl),
):
    """Return all active slides for the storefront hero slider — public, no auth."""
    return await ctrl.list_slides_public()
