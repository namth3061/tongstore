"""
ProductMediaController — thin glue between router and service.
"""
from fastapi import HTTPException, status

from features.product.product_media_schema import (
    ProductMediaCreate,
    ProductMediaUpdate,
    ProductMediaBulkCreate,
    ProductMediaReorder,
)
from features.product.product_media_service import ProductMediaService


class ProductMediaController:
    """Exposes ProductMedia operations to the router."""

    def __init__(self, service: ProductMediaService):
        self._svc: ProductMediaService = service

    # ── Private helpers ──────────────────────────────────────────────────────────

    @staticmethod
    def _media_dict(m, public: bool = False) -> dict:
        base = {
            "id": m.id,
            "product_id": m.product_id,
            "url": m.url,
            "type": m.type,
            "alt_text": m.alt_text,
            "position": m.position,
            "created_at": m.created_at.isoformat() if m.created_at else "",
            "updated_at": m.updated_at.isoformat() if m.updated_at else "",
        }
        if not public:
            base["is_active"] = m.is_active
        return base

    # ── Admin write operations ───────────────────────────────────────────────────

    async def create_media(
        self, product_id: str, data: ProductMediaCreate
    ) -> dict:
        """Create a single media item for a product."""
        media = await self._svc.create(product_id, data)
        return self._media_dict(media)

    async def create_media_bulk(
        self, product_id: str, data: ProductMediaBulkCreate
    ) -> list[dict]:
        """Bulk-create multiple media items."""
        items = await self._svc.create_bulk(product_id, data)
        return [self._media_dict(m) for m in items]

    async def update_media(
        self, media_id: str, data: ProductMediaUpdate
    ) -> dict:
        """Update a media item."""
        media = await self._svc.update(media_id, data)
        if not media:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không tìm thấy media",
            )
        return self._media_dict(media)

    async def delete_media(self, media_id: str) -> None:
        """Delete a media item."""
        deleted = await self._svc.delete(media_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không tìm thấy media",
            )

    async def reorder_media(
        self, product_id: str, data: ProductMediaReorder
    ) -> dict:
        """Reorder media items for a product."""
        await self._svc.reorder(product_id, data.ordered_ids)
        return {"product_id": product_id, "ordered_ids": data.ordered_ids}

    # ── Read operations ──────────────────────────────────────────────────────────

    async def list_media(
        self,
        product_id: str,
        active_only: bool = False,
        page: int = 1,
        limit: int = 20,
    ) -> dict:
        """List media for a product (admin — includes is_active)."""
        skip = (page - 1) * limit
        items = await self._svc.get_by_product(
            product_id, active_only=active_only, skip=skip, limit=limit
        )
        total = await self._svc.count_by_product(product_id, active_only=active_only)
        total_pages = (total + limit - 1) // limit if total > 0 else 1
        return {
            "data": [self._media_dict(m) for m in items],
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
        }

    async def list_media_public(
        self,
        product_id: str,
        page: int = 1,
        limit: int = 20,
    ) -> dict:
        """List active media for a product (public — hides is_active)."""
        skip = (page - 1) * limit
        items = await self._svc.get_by_product(
            product_id, active_only=True, skip=skip, limit=limit
        )
        total = await self._svc.count_by_product(product_id, active_only=True)
        total_pages = (total + limit - 1) // limit if total > 0 else 1
        return {
            "data": [self._media_dict(m, public=True) for m in items],
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
        }

    async def get_media(self, media_id: str) -> dict:
        """Get a single media item by ID."""
        media = await self._svc.get_by_id(media_id)
        if not media:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không tìm thấy media",
            )
        return self._media_dict(media)
