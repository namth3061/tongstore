"""
Admin Unit router — CRUD for units.
Prefix: /api/v1/admin/units
Access: ADMIN or USER (via admin_auth_required)
Delete guarded: blocked if referenced by any ProductUnit.
"""
from fastapi import APIRouter, Depends, Query, status

from container import unit_service
from features.unit.unit_schema import (
    UnitCreate,
    UnitResponse,
    UnitUpdate,
)
from features.unit.unit_controller import UnitController
from features.unit.unit_service import UnitService
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/units", tags=["Admin Units"])


def get_ctrl(svc: UnitService = Depends(unit_service)) -> UnitController:
    return UnitController(svc)


@router.get("")
async def admin_list_units(
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: UnitController = Depends(get_ctrl),
):
    """
    List all units with product count for admin.
    """
    return await ctrl.list_units_with_count()


@router.post("", response_model=UnitResponse, status_code=status.HTTP_201_CREATED)
async def admin_create_unit(
    data: UnitCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: UnitController = Depends(get_ctrl),
):
    """Create a new unit — ADMIN or USER."""
    return await ctrl.create_unit(data)


@router.put("/{unit_id}", response_model=UnitResponse)
async def admin_update_unit(
    unit_id: str,
    data: UnitUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: UnitController = Depends(get_ctrl),
):
    """Update a unit name — ADMIN or USER."""
    return await ctrl.update_unit(unit_id, data)


@router.delete("/{unit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_unit(
    unit_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    ctrl: UnitController = Depends(get_ctrl),
):
    """
    Delete a unit — blocked if referenced by any ProductUnit.
    Returns 422 with DELETE_BLOCKED error.
    """
    await ctrl.delete_unit(unit_id)
