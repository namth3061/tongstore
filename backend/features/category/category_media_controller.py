"""
CategoryMediaController — thin glue between router and service.
"""
from fastapi import HTTPException, status

from features.category.category_media_model import CategoryMedia
from features.category.category_media_service import CategoryMediaService
from features.category.category_schema import (
    CategoryMediaBulkCreate,
    CategoryMediaCreate,
    CategoryMediaListResponse,
    CategoryMediaReorder,
    CategoryMediaResponse,
    CategoryMediaUpdate,
)


class CategoryMediaController:
    """Exposes CategoryMedia operations to the router."""

    def __init__(self, service: CategoryMediaService):
        self._svc: CategoryMediaService = service

    async def _require_category(self, category_id: str) -> None:
        if not await self._svc.category_exists(category_id):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không tìm thấy danh mục.",
            )

    async def _require_media(self, category_id: str, media_id: str) -> CategoryMedia:
        media = await self._svc.get_by_id(media_id)
        if not media or media.category_id != category_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không tìm thấy media cho danh mục này",
            )
        return media

    async def list_media(
        self,
        category_id: str,
        active_only: bool = False,
        page: int = 1,
        limit: int = 20,
    ) -> CategoryMediaListResponse:
        await self._require_category(category_id)
        items = await self._svc.get_by_category(
            category_id, active_only=active_only, skip=(page - 1) * limit, limit=limit
        )
        total = await self._svc.count_by_category(category_id, active_only=active_only)
        return CategoryMediaListResponse(
            data=[CategoryMediaResponse.model_validate(m) for m in items],
            total=total,
            page=page,
            limit=limit,
            total_pages=(total + limit - 1) // limit if total > 0 else 1,
        )

    async def get_media(self, category_id: str, media_id: str) -> CategoryMediaResponse:
        media = await self._require_media(category_id, media_id)
        return CategoryMediaResponse.model_validate(media)

    async def create_media(
        self, category_id: str, data: CategoryMediaCreate
    ) -> CategoryMediaResponse:
        await self._require_category(category_id)
        media = await self._svc.create(category_id, data)
        return CategoryMediaResponse.model_validate(media)

    async def create_media_bulk(
        self, category_id: str, data: CategoryMediaBulkCreate
    ) -> list[CategoryMediaResponse]:
        await self._require_category(category_id)
        items = await self._svc.create_bulk(category_id, data)
        return [CategoryMediaResponse.model_validate(m) for m in items]

    async def update_media(
        self, category_id: str, media_id: str, data: CategoryMediaUpdate
    ) -> CategoryMediaResponse:
        await self._require_media(category_id, media_id)
        media = await self._svc.update(media_id, data)
        return CategoryMediaResponse.model_validate(media)

    async def delete_media(self, category_id: str, media_id: str) -> None:
        await self._require_media(category_id, media_id)
        await self._svc.delete(media_id)

    async def reorder_media(self, category_id: str, data: CategoryMediaReorder) -> dict:
        await self._require_category(category_id)
        await self._svc.reorder(category_id, data.ordered_ids)
        return {"category_id": category_id, "ordered_ids": data.ordered_ids}
