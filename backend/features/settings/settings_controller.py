"""SettingsController — thin layer between router and service."""
from fastapi import HTTPException, status

from core.basecontroller import BaseController
from features.settings.settings_schema import (
    SettingsUpsert,
    SettingsResponse,
    SettingsListResponse,
    SettingsGroupResponse,
)
from features.settings.settings_service import SettingsService


class SettingsController(BaseController[SettingsService]):
    """Exposes settings-related operations to the router."""

    def __init__(self, service: SettingsService):
        super().__init__(service)
        self._svc: SettingsService = service

    # ── Upsert ────────────────────────────────────────────────────────────────

    async def upsert_setting(self, key: str, data: SettingsUpsert) -> SettingsResponse:
        """PUT /admin/settings/{key} — create-or-update a setting by key."""
        setting = await self._svc.upsert(key, data)
        return SettingsResponse.model_validate(setting)

    # ── Reads ─────────────────────────────────────────────────────────────────

    async def get_setting(self, key: str) -> SettingsResponse:
        setting = await self._svc.get_by_key(key)
        if not setting:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Setting '{key}' not found",
            )
        return SettingsResponse.model_validate(setting)

    async def list_settings(
        self,
        page: int = 1,
        limit: int = 100,
    ) -> SettingsListResponse:
        """GET /admin/settings — paginated list of all settings."""
        skip = (page - 1) * limit
        settings, total = await self._svc.get_all_paginated(skip=skip, limit=limit)
        return SettingsListResponse(
            data=[SettingsResponse.model_validate(s) for s in settings],
            total=total,
            page=page,
            limit=limit,
        )

    async def list_settings_by_group(
        self,
        group: str,
        page: int = 1,
        limit: int = 100,
    ) -> SettingsGroupResponse:
        """GET /admin/settings/group/{group} — settings filtered by group."""
        skip = (page - 1) * limit
        settings, _ = await self._svc.get_by_group(group, skip=skip, limit=limit)
        return SettingsGroupResponse(
            group=group,
            data=[SettingsResponse.model_validate(s) for s in settings],
        )

    # ── Delete ────────────────────────────────────────────────────────────────

    async def delete_setting(self, key: str) -> None:
        """DELETE /admin/settings/{key}."""
        existing = await self._svc.get_by_key(key)
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Setting '{key}' not found",
            )
        await self._svc.delete(existing.id)
