"""
SlideController — thin layer between router and service.
"""
from fastapi import HTTPException, status

from core.basecontroller import BaseController
from features.slide.slide_schema import (
    SlideCreate,
    SlideCreateResponse,
    SlideResponse,
    SlidesPublicResponse,
    SlideUpdate,
)
from features.slide.slide_service import SlideService


class SlideController(BaseController[SlideService]):
    """Exposes slide-related operations to the router."""

    def __init__(self, service: SlideService):
        super().__init__(service)
        self._svc: SlideService = service

    # ── Public (storefront) ─────────────────────────────────────────────────────

    async def list_slides_public(self) -> SlidesPublicResponse:
        """Return all active slides for the storefront hero slider."""
        slides = await self._svc.get_active()
        return SlidesPublicResponse(
            slides=[SlideResponse.model_validate(s) for s in slides],
        )

    # ── Admin ───────────────────────────────────────────────────────────────────

    async def list_slides(
        self,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[SlideResponse], int]:
        """Admin: paginated list of all slides."""
        slides, total = await self._svc.get_filtered(skip=skip, limit=limit)
        return [SlideResponse.model_validate(s) for s in slides], total

    async def get_slide(self, slide_id: str) -> SlideResponse:
        slide = await self._svc.get_by_id(slide_id)
        if not slide:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Slide not found",
            )
        return SlideResponse.model_validate(slide)

    async def create_slide(self, data: SlideCreate) -> SlideCreateResponse:
        slide = await self._svc.create_slide(data)
        return SlideCreateResponse.model_validate(slide)

    async def update_slide(self, slide_id: str, data: SlideUpdate) -> SlideResponse:
        slide = await self._svc.update_slide(slide_id, data)
        if not slide:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Slide not found",
            )
        return SlideResponse.model_validate(slide)

    async def delete_slide(self, slide_id: str) -> None:
        existing = await self._svc.get_by_id(slide_id)
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Slide not found",
            )
        await self._svc.delete(slide_id)
