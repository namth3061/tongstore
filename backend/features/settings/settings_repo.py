"""SettingsRepository — key-based upsert + filtered queries."""
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from core.baserepo import BaseRepo
from features.settings.settings_model import Settings


class SettingsRepo(BaseRepo[Settings]):
    """Inherits generic CRUD; adds key-based upsert and group queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, Settings)

    # ── Key-based upsert ───────────────────────────────────────────────────────

    async def upsert_by_key(self, key: str, **kwargs) -> Settings:
        """
        Create the setting if it doesn't exist, otherwise update it.
        Returns the (new or updated) Settings instance.
        """
        instance = await self.get_by_key(key)
        if instance is None:
            # Create
            instance = await self.create(key=key, **kwargs)
        else:
            # Callers pass only the fields they set (service uses exclude_unset), so
            # apply them verbatim — including an explicit None to clear a value.
            if kwargs:
                instance = await self.update(instance.id, **kwargs)
        return instance

    async def get_by_key(self, key: str) -> Settings | None:
        """Return a setting by its unique key."""
        stmt = select(Settings).where(Settings.key == key)
        result = await self._session.execute(stmt)
        return result.scalars().first()

    # ── Group queries ───────────────────────────────────────────────────────────

    async def get_by_group(
        self,
        group: str,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[Settings], int]:
        """Paginated list of settings for a given group."""
        stmt = (
            select(Settings)
            .where(Settings.group == group)
            .order_by(Settings.key)
            .offset(skip)
            .limit(limit)
        )
        count_stmt = select(func.count(Settings.id)).where(Settings.group == group)
        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0
        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total

    async def get_all_paginated(
        self,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[Settings], int]:
        """Paginated list of all settings."""
        stmt = select(Settings).order_by(Settings.group, Settings.key).offset(skip).limit(limit)
        count_stmt = select(func.count(Settings.id))
        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0
        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total
