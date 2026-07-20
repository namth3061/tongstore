"""SettingsService — business logic layer."""
from core.baseservice import BaseService
from features.settings.settings_model import Settings
from features.settings.settings_repo import SettingsRepo
from features.settings.settings_schema import SettingsUpsert


class SettingsService(BaseService[Settings]):
    """Depends on SettingsRepo (injected via container)."""

    def __init__(self, repo: SettingsRepo):
        super().__init__(repo)
        self._repo: SettingsRepo = repo

    # ── Upsert ─────────────────────────────────────────────────────────────────

    async def upsert(self, key: str, data: SettingsUpsert) -> Settings:
        """
        Create the setting row if key doesn't exist;
        update it in-place if it does.
        """
        # exclude_unset: only write the fields the caller actually sent. Without it,
        # SettingsUpsert's defaults (group="general", is_active=True) would overwrite
        # an existing setting's group/is_active on every value-only update.
        return await self._repo.upsert_by_key(key, **data.model_dump(exclude_unset=True))

    # ── Reads ─────────────────────────────────────────────────────────────────

    async def get_by_key(self, key: str) -> Settings | None:
        return await self._repo.get_by_key(key)

    async def get_by_group(
        self,
        group: str,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[Settings], int]:
        return await self._repo.get_by_group(group, skip=skip, limit=limit)

    async def get_all_paginated(
        self,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[Settings], int]:
        return await self._repo.get_all_paginated(skip=skip, limit=limit)
