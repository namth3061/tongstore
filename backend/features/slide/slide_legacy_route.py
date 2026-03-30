"""
Legacy slide router (backward compat) — /api/slides → /api/v1/slides.
"""
from fastapi import APIRouter, Depends

from container import slide_service
from features.slide.slide_controller import SlideController
from features.slide.slide_schema import SlidesPublicResponse
from features.slide.slide_service import SlideService

router = APIRouter(prefix="/slides", tags=["Slides (Legacy)"])


def get_ctrl(svc: SlideService = Depends(slide_service)) -> SlideController:
    return SlideController(svc)


@router.get("", response_model=SlidesPublicResponse)
async def list_slides_legacy(
    ctrl: SlideController = Depends(get_ctrl),
):
    """Public: return all active slides — legacy route at /api/slides."""
    return await ctrl.list_slides_public()
