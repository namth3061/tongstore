"""
CategoryMedia repository — CRUD + category-scoped queries.
"""
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from core.baserepo import BaseRepo
from features.category.category_media_model import CategoryMedia
from features.models import Category


class CategoryMediaRepo(BaseRepo[CategoryMedia]):
    """Inherits generic CRUD; adds media-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, CategoryMedia)

    async def category_exists(self, category_id: str) -> bool:
        stmt = select(Category.id).where(
            Category.id == category_id, Category.deleted_at.is_(None)
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none() is not None

    async def get_by_category(
        self,
        category_id: str,
        active_only: bool = False,
        skip: int = 0,
        limit: int = 20,
    ) -> list[CategoryMedia]:
        """Return all media for a category, ordered by position."""
        stmt = (
            select(CategoryMedia)
            .where(CategoryMedia.category_id == category_id)
            .order_by(CategoryMedia.position.asc(), CategoryMedia.created_at.asc())
            .offset(skip)
            .limit(limit)
        )
        if active_only:
            stmt = stmt.where(CategoryMedia.is_active.is_(True))
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def count_by_category(self, category_id: str, active_only: bool = False) -> int:
        """Return total media count for a category."""
        stmt = select(func.count(CategoryMedia.id)).where(
            CategoryMedia.category_id == category_id
        )
        if active_only:
            stmt = stmt.where(CategoryMedia.is_active.is_(True))
        result = await self._session.execute(stmt)
        return result.scalar() or 0

    async def max_position(self, category_id: str) -> int:
        """Return the highest position value for a category (or -1 if none)."""
        stmt = select(func.max(CategoryMedia.position)).where(
            CategoryMedia.category_id == category_id
        )
        result = await self._session.execute(stmt)
        highest = result.scalar()
        return -1 if highest is None else highest

    async def bulk_create(self, items: list[dict]) -> list[CategoryMedia]:
        """Insert multiple media rows in one shot."""
        instances = [CategoryMedia(**item) for item in items]
        self._session.add_all(instances)
        await self._session.flush()
        for inst in instances:
            await self._session.refresh(inst)
        return instances

    async def reorder(self, category_id: str, ordered_ids: list[str]) -> None:
        """Set position = index for each media ID, within this category only."""
        for idx, media_id in enumerate(ordered_ids):
            stmt = (
                update(CategoryMedia)
                .where(CategoryMedia.id == media_id)
                .where(CategoryMedia.category_id == category_id)
                .values(position=idx)
            )
            await self._session.execute(stmt)
        await self._session.flush()
