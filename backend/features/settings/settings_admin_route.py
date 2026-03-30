"""
Admin Settings router — upsert / read / delete by key.
Prefix: /api/v1/admin/settings
Access: ADMIN or STAFF (via admin_auth_required)

Standard setting keys used by the store:
  General:      store_name, store_tagline, logo_url, favicon_url, footer_text
  SEO:          meta_title, meta_description, meta_keywords, og_image
  Contact:      hotline, phone, email, address, zalo_url, messenger_url, facebook_url
  Policy:       privacy_policy, refund_policy, shipping_policy, terms_of_service
  About:        about_us, about_short_description
  Business:     business_name, tax_code, bank_account
  Social:       social_links (JSON)
  Integration:  zalo_app_id, zalo_verification, google_analytics, google_tag_manager
"""
from fastapi import APIRouter, Depends, Query, status

from container import settings_service
from core.auth_admin import admin_auth_required, CurrentAdmin
from features.settings.settings_controller import SettingsController
from features.settings.settings_schema import (
    SettingsUpsert,
    SettingsResponse,
    SettingsListResponse,
    SettingsGroupResponse,
)
from features.settings.settings_service import SettingsService

router = APIRouter(prefix="/admin/settings", tags=["Admin Settings"])


def get_ctrl(svc: SettingsService = Depends(settings_service)) -> SettingsController:
    return SettingsController(svc)


# ── Upsert ────────────────────────────────────────────────────────────────────

@router.put(
    "/{key}",
    response_model=SettingsResponse,
    summary="Upsert setting by key",
    description=(
        "Create or update a setting identified by `key`. "
        "All fields except `key` are optional — missing fields are ignored (partial update)."
    ),
)
async def admin_upsert_setting(
    key: str,
    data: SettingsUpsert,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SettingsController = Depends(get_ctrl),
):
    """
    PUT /api/v1/admin/settings/{key}
    Upsert a setting by its unique key.
    """
    return await ctrl.upsert_setting(key, data)


# ── Reads ─────────────────────────────────────────────────────────────────────

@router.get(
    "",
    response_model=SettingsListResponse,
    summary="List all settings",
)
async def admin_list_settings(
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=500),
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SettingsController = Depends(get_ctrl),
):
    """
    GET /api/v1/admin/settings
    Paginated list of all settings.
    """
    return await ctrl.list_settings(page=page, limit=limit)


@router.get(
    "/group/{group}",
    response_model=SettingsGroupResponse,
    summary="List settings by group",
)
async def admin_list_settings_by_group(
    group: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SettingsController = Depends(get_ctrl),
):
    """
    GET /api/v1/admin/settings/group/{group}
    Returns all settings belonging to a group (e.g. "contact", "seo", "policy").
    """
    return await ctrl.list_settings_by_group(group)


@router.get(
    "/{key}",
    response_model=SettingsResponse,
    summary="Get a single setting",
)
async def admin_get_setting(
    key: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SettingsController = Depends(get_ctrl),
):
    """
    GET /api/v1/admin/settings/{key}
    Retrieve a single setting by its unique key.
    """
    return await ctrl.get_setting(key)


# ── Delete ───────────────────────────────────────────────────────────────────

@router.delete(
    "/{key}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a setting",
)
async def admin_delete_setting(
    key: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: SettingsController = Depends(get_ctrl),
):
    """
    DELETE /api/v1/admin/settings/{key}
    Remove a setting by its unique key.
    """
    await ctrl.delete_setting(key)
