"""
Concrete SlideRepository.
"""
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from core.baserepo import BaseRepo
from features.slide_model import Slide


class SlideRepo(BaseRepo[Slide]):
    """Inherits generic CRUD; adds slide-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, Slide)

    async def get_filtered(
        self,
        skip: int = 0,
        limit: int = 100,
        active_only: bool = False,
    ) -> tuple[list[Slide], int]:
        """Paginated list of slides, optionally filtering active only."""
        stmt = select(Slide).order_by(Slide.sort_order, Slide.created_at)
        count_stmt = select(func.count(Slide.id))

        if active_only:
            stmt = stmt.where(Slide.is_active == True)
            count_stmt = count_stmt.where(Slide.is_active == True)

        stmt = stmt.offset(skip).limit(limit)
        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0
        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total

    async def get_active(self) -> list[Slide]:
        """Return all active slides ordered by sort_order."""
        stmt = (
            select(Slide)
            .where(Slide.is_active == True)
            .order_by(Slide.sort_order, Slide.created_at)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())
