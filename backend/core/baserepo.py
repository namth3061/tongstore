"""
Generic async repository — implements the standard CRUD contract.
"""
from datetime import datetime, timezone
from typing import Generic, TypeVar, Sequence

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from core.basemodel import BaseModel

Model = TypeVar("Model", bound=BaseModel)

_utcnow = lambda: datetime.now(timezone.utc)


class BaseRepo(Generic[Model]):
    """Inject <Model> when subclassing."""

    def __init__(self, session: AsyncSession, model: type[Model]):
        self._session = session
        self._model   = model

    # ── Create ─────────────────────────────────────────────────────────────

    async def create(self, **kwargs) -> Model:
        instance = self._model(**kwargs)
        self._session.add(instance)
        await self._session.flush()
        await self._session.refresh(instance)
        return instance

    # ── Read ───────────────────────────────────────────────────────────────

    async def get_by_id(self, id: str) -> Model | None:
        stmt = select(self._model).where(
            self._model.id == id,
            self._model.deleted_at.is_(None),
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_all(self, skip: int = 0, limit: int = 100) -> Sequence[Model]:
        stmt = (
            select(self._model)
            .where(self._model.deleted_at.is_(None))
            .offset(skip)
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return result.scalars().all()

    # ── Update ─────────────────────────────────────────────────────────────

    async def update(self, id: str, **kwargs) -> Model | None:
        instance = await self.get_by_id(id)
        if not instance:
            return None
        for key, value in kwargs.items():
            setattr(instance, key, value)
        await self._session.flush()
        await self._session.refresh(instance)
        return instance

    # ── Delete ─────────────────────────────────────────────────────────────

    async def delete(self, id: str) -> bool:
        """Hard delete — bypasses soft-delete column."""
        from sqlalchemy import delete as sql_delete
        stmt = sql_delete(self._model).where(self._model.id == id)
        result = await self._session.execute(stmt)
        return result.rowcount > 0

    async def soft_delete(self, id: str) -> bool:
        """Soft delete — sets deleted_at timestamp (overridable per-model)."""
        stmt = (
            update(self._model)
            .where(self._model.id == id, self._model.deleted_at.is_(None))
            .values(deleted_at=_utcnow())
        )
        result = await self._session.execute(stmt)
        return result.rowcount > 0

