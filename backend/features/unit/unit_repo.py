"""
Concrete UnitRepository.
"""
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from core.baserepo import BaseRepo
from features.models import Unit, ProductUnit


class UnitRepo(BaseRepo[Unit]):
    """Inherits generic CRUD; adds unit-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, Unit)

    async def get_by_name(self, name: str) -> Unit | None:
        stmt = select(Unit).where(Unit.name == name)
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def exists_by_name(self, name: str) -> bool:
        return await self.get_by_name(name) is not None

    async def get_with_product_count(self, skip: int = 0, limit: int = 100) -> list[dict]:
        """
        Return units with the number of linked products for each.
        Uses a LEFT JOIN to include units even if no products reference them.
        """
        from sqlalchemy.orm import aliased
        stmt = (
            select(Unit, func.count(ProductUnit.id).label("product_count"))
            .outerjoin(ProductUnit, ProductUnit.unit_id == Unit.id)
            .group_by(Unit.id)
            .order_by(Unit.name)
            .offset(skip)
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return [
            {
                "id": row.Unit.id,
                "name": row.Unit.name,
                "type": row.Unit.type,
                "product_count": row.product_count,
                "created_at": row.Unit.created_at.isoformat() if row.Unit.created_at else "",
                "updated_at": row.Unit.updated_at.isoformat() if row.Unit.updated_at else "",
            }
            for row in result.all()
        ]

    async def is_used_by_product_units(self, unit_id: str) -> bool:
        """True if the unit is referenced by any ProductUnit rows."""
        stmt = select(func.count(ProductUnit.id)).where(ProductUnit.unit_id == unit_id)
        result = await self._session.execute(stmt)
        return result.scalar() > 0
