"""
ProductMedia service — business logic layer.
"""
from core.baseservice import BaseService
from features.product.product_media_model import ProductMedia
from features.product.product_media_repo import ProductMediaRepo
from features.product.product_media_schema import (
    ProductMediaCreate,
    ProductMediaUpdate,
    ProductMediaBulkCreate,
)


class ProductMediaService(BaseService[ProductMedia]):
    """Depends on ProductMediaRepo (injected via container)."""

    def __init__(self, repo: ProductMediaRepo):
        super().__init__(repo)
        self._repo: ProductMediaRepo = repo

    # ── Product-scoped reads ────────────────────────────────────────────────────

    async def get_by_product(
        self,
        product_id: str,
        active_only: bool = False,
        skip: int = 0,
        limit: int = 20,
    ) -> list[ProductMedia]:
        return await self._repo.get_by_product(
            product_id, active_only=active_only, skip=skip, limit=limit
        )

    async def count_by_product(self, product_id: str, active_only: bool = False) -> int:
        return await self._repo.count_by_product(product_id, active_only=active_only)

    # ── Write operations ────────────────────────────────────────────────────────

    async def create(self, product_id: str, data: ProductMediaCreate) -> ProductMedia:
        """Create a single media item. Auto-assigns position if not provided."""
        if data.position == 0:
            # Auto-assign to end of current list
            max_pos = await self._repo.max_position(product_id)
            data.position = max_pos + 1

        return await self._repo.create(
            product_id=product_id,
            url=data.url,
            type=data.type,
            alt_text=data.alt_text,
            position=data.position,
            is_active=data.is_active,
        )

    async def create_bulk(
        self, product_id: str, data: ProductMediaBulkCreate
    ) -> list[ProductMedia]:
        """Bulk-create multiple media items, auto-assigning positions."""
        max_pos = await self._repo.max_position(product_id)
        items = []
        for idx, item in enumerate(data.items):
            items.append(
                {
                    "product_id": product_id,
                    "url": item.url,
                    "type": item.type,
                    "alt_text": item.alt_text,
                    "position": item.position if item.position > 0 else max_pos + idx + 1,
                    "is_active": item.is_active,
                }
            )
        return await self._repo.bulk_create(items)

    async def update(self, id: str, data: ProductMediaUpdate) -> ProductMedia | None:
        """Partial update — only provided fields are applied."""
        payload = data.model_dump(exclude_unset=True)
        if not payload:
            return await self._repo.get_by_id(id)
        return await self._repo.update(id, **payload)

    async def delete(self, id: str) -> bool:
        return await self._repo.delete(id)

    async def delete_by_product(self, product_id: str) -> int:
        """Delete all media for a product. Returns count deleted."""
        return await self._repo.delete_by_product(product_id)

    async def reorder(self, product_id: str, ordered_ids: list[str]) -> None:
        """Apply a new position order to a product's media."""
        await self._repo.reorder(product_id, ordered_ids)

    async def get_by_id(self, id: str) -> ProductMedia | None:
        return await self._repo.get_by_id(id)
