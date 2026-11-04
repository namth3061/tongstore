"""
Concrete CategoryRepository.
"""
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from core.baserepo import BaseRepo
from features.models import Category, Product


class CategoryRepo(BaseRepo[Category]):
    """Inherits generic CRUD; adds category-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, Category)

    async def get_by_id(self, id: str) -> Category | None:
        stmt = (
            select(Category)
            .options(selectinload(Category.media))
            .where(Category.id == id, Category.deleted_at.is_(None))
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_all(self, skip: int = 0, limit: int = 100) -> list[Category]:
        stmt = (
            select(Category)
            .options(selectinload(Category.media))
            .where(Category.deleted_at.is_(None))
            .offset(skip)
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def update(self, id: str, **kwargs) -> Category | None:
        instance = await super().update(id, **kwargs)
        if instance is None:
            return None
        # The base update's refresh() expires media, and a lazy load fails under asyncio.
        return await self.get_by_id(id)

    async def get_by_slug(self, slug: str) -> Category | None:
        stmt = (
            select(Category)
            .options(selectinload(Category.media))
            .where(and_(Category.slug == slug, Category.deleted_at.is_(None)))
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def exists_by_slug(self, slug: str) -> bool:
        cat = await self.get_by_slug(slug)
        return cat is not None

    async def has_products(self, category_id: str) -> bool:
        """True if category has 1+ products."""
        stmt = select(func.count(Product.id)).where(Product.category_id == category_id)
        result = await self._session.execute(stmt)
        return result.scalar() > 0

    async def get_filtered(self, skip: int = 0, limit: int = 100) -> tuple[list[Category], int]:
        """Paginated list of all categories (non–soft-deleted)."""
        from sqlalchemy import func as sa_func
        active = Category.deleted_at.is_(None)
        stmt = (
            select(Category)
            .options(selectinload(Category.media))
            .where(active)
            .order_by(Category.name)
            .offset(skip)
            .limit(limit)
        )
        count_stmt = select(sa_func.count(Category.id)).where(active)
        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0
        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total
