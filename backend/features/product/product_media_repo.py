"""
ProductMedia repository — CRUD + product-scoped queries.
"""
from sqlalchemy import select, delete, update, func
from sqlalchemy.ext.asyncio import AsyncSession

from core.baserepo import BaseRepo
from features.product.product_media_model import ProductMedia


class ProductMediaRepo(BaseRepo[ProductMedia]):
    """Inherits generic CRUD; adds media-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, ProductMedia)

    # ── Product-scoped queries ───────────────────────────────────────────────────

    async def get_by_product(
        self,
        product_id: str,
        active_only: bool = False,
        skip: int = 0,
        limit: int = 20,
    ) -> list[ProductMedia]:
        """Return all media for a product, ordered by position."""
        stmt = (
            select(ProductMedia)
            .where(ProductMedia.product_id == product_id)
            .order_by(ProductMedia.position.asc(), ProductMedia.created_at.asc())
            .offset(skip)
            .limit(limit)
        )
        if active_only:
            stmt = stmt.where(ProductMedia.is_active == True)
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def count_by_product(self, product_id: str, active_only: bool = False) -> int:
        """Return total media count for a product."""
        stmt = select(func.count(ProductMedia.id)).where(
            ProductMedia.product_id == product_id
        )
        if active_only:
            stmt = stmt.where(ProductMedia.is_active == True)
        result = await self._session.execute(stmt)
        return result.scalar() or 0

    async def max_position(self, product_id: str) -> int:
        """Return the highest position value for a product (or -1 if none)."""
        stmt = select(func.max(ProductMedia.position)).where(
            ProductMedia.product_id == product_id
        )
        result = await self._session.execute(stmt)
        return result.scalar() or -1

    async def bulk_create(self, items: list[dict]) -> list[ProductMedia]:
        """Insert multiple media rows in one shot."""
        instances = [ProductMedia(**item) for item in items]
        self._session.add_all(instances)
        await self._session.flush()
        for inst in instances:
            await self._session.refresh(inst)
        return instances

    async def delete_by_product(self, product_id: str) -> int:
        """Delete all media for a product. Returns count deleted."""
        stmt = delete(ProductMedia).where(ProductMedia.product_id == product_id)
        result = await self._session.execute(stmt)
        return result.rowcount

    async def reorder(
        self,
        product_id: str,
        ordered_ids: list[str],
    ) -> None:
        """
        Reorder media for a product.
        ``ordered_ids`` is the list of media IDs in the desired order.
        Sets position = index for each.
        """
        for idx, mid in enumerate(ordered_ids):
            stmt = (
                update(ProductMedia)
                .where(ProductMedia.id == mid)
                .where(ProductMedia.product_id == product_id)
                .values(position=idx)
            )
            await self._session.execute(stmt)
        await self._session.flush()
