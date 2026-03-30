"""
Unit router (public) — list units.
Prefix: /api/v1/units
"""
from fastapi import APIRouter, Depends

from container import unit_service
from features.unit.unit_schema import UnitResponse
from features.unit.unit_controller import UnitController
from features.unit.unit_service import UnitService
from core.auth import auth_required

router = APIRouter(prefix="/units", tags=["Units"])


def get_ctrl(svc: UnitService = Depends(unit_service)) -> UnitController:
    return UnitController(svc)


@router.get("", response_model=list[UnitResponse])
async def list_units(
    _: None = Depends(auth_required),
    ctrl: UnitController = Depends(get_ctrl),
):
    return await ctrl.list_units()
