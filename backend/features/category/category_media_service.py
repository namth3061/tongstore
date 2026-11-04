"""
CategoryMedia service — business logic layer.
"""
from core.baseservice import BaseService
from features.category.category_media_model import CategoryMedia
from features.category.category_media_repo import CategoryMediaRepo
from features.category.category_schema import (
    CategoryMediaBulkCreate,
    CategoryMediaCreate,
    CategoryMediaUpdate,
)

# Only alt_text is nullable; an explicit null elsewhere would violate NOT NULL.
_NULLABLE_FIELDS = {"alt_text"}


class CategoryMediaService(BaseService[CategoryMedia]):
    """Depends on CategoryMediaRepo (injected via container)."""

    def __init__(self, repo: CategoryMediaRepo):
        super().__init__(repo)
        self._repo: CategoryMediaRepo = repo

    async def category_exists(self, category_id: str) -> bool:
        return await self._repo.category_exists(category_id)

    async def get_by_category(
        self,
        category_id: str,
        active_only: bool = False,
        skip: int = 0,
        limit: int = 20,
    ) -> list[CategoryMedia]:
        return await self._repo.get_by_category(
            category_id, active_only=active_only, skip=skip, limit=limit
        )

    async def count_by_category(self, category_id: str, active_only: bool = False) -> int:
        return await self._repo.count_by_category(category_id, active_only=active_only)

    async def create(self, category_id: str, data: CategoryMediaCreate) -> CategoryMedia:
        """Create a single media item. Position 0 means append to the end."""
        position = data.position
        if position == 0:
            position = await self._repo.max_position(category_id) + 1

        return await self._repo.create(
            category_id=category_id,
            url=data.url,
            alt_text=data.alt_text,
            position=position,
            is_active=data.is_active,
        )

    async def create_bulk(
        self, category_id: str, data: CategoryMediaBulkCreate
    ) -> list[CategoryMedia]:
        """Bulk-create media items. Position 0 means append to the end."""
        max_pos = await self._repo.max_position(category_id)
        items = [
            {
                "category_id": category_id,
                "url": item.url,
                "alt_text": item.alt_text,
                "position": item.position if item.position > 0 else max_pos + idx + 1,
                "is_active": item.is_active,
            }
            for idx, item in enumerate(data.items)
        ]
        return await self._repo.bulk_create(items)

    async def update(self, id: str, data: CategoryMediaUpdate) -> CategoryMedia | None:
        """Partial update — only provided fields are applied."""
        payload = {
            field: value
            for field, value in data.model_dump(exclude_unset=True).items()
            if value is not None or field in _NULLABLE_FIELDS
        }
        if not payload:
            return await self._repo.get_by_id(id)
        return await self._repo.update(id, **payload)

    async def reorder(self, category_id: str, ordered_ids: list[str]) -> None:
        """Apply a new position order to a category's media."""
        await self._repo.reorder(category_id, ordered_ids)
