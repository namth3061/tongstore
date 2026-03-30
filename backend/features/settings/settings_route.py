"""
Public Settings router — read-only settings for storefront UI.
Prefix: /api/v1/settings
Public — no auth required.
"""
from fastapi import APIRouter, Depends, HTTPException, status

from container import settings_service
from features.settings.settings_controller import SettingsController
from features.settings.settings_schema import (
    SettingsResponse,
    SettingsGroupResponse,
)
from features.settings.settings_service import SettingsService

router = APIRouter(prefix="/settings", tags=["Settings"])


def get_ctrl(svc: SettingsService = Depends(settings_service)) -> SettingsController:
    return SettingsController(svc)


@router.get("/group/{group}", response_model=SettingsGroupResponse)
async def list_active_settings_by_group(
    group: str,
    ctrl: SettingsController = Depends(get_ctrl),
):
    """Return active settings for a group (e.g. about, contact, seo)."""
    res = await ctrl.list_settings_by_group(group)
    res.data = [item for item in res.data if item.is_active]
    return res


@router.get("/{key}", response_model=SettingsResponse)
async def get_active_setting(
    key: str,
    ctrl: SettingsController = Depends(get_ctrl),
):
    """Return one active setting by key."""
    setting = await ctrl.get_setting(key)
    if not setting.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Setting '{key}' not found",
        )
    return setting
