"""
UnitController — thin layer between router and service.
"""
from fastapi import HTTPException, status

from core.basecontroller import BaseController
from features.unit.unit_schema import (
    UnitCreate,
    UnitResponse,
    UnitUpdate,
)
from features.unit.unit_service import UnitService


class UnitController(BaseController[UnitService]):
    """Exposes unit-related operations to the router."""

    def __init__(self, service: UnitService):
        super().__init__(service)
        self._svc: UnitService = service

    async def create_unit(self, data: UnitCreate) -> UnitResponse:
        try:
            unit = await self._svc.create_unit(data)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        return UnitResponse.model_validate(unit)

    async def update_unit(self, id: str, data: UnitUpdate) -> UnitResponse:
        try:
            unit = await self._svc.update_unit(id, data)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not unit:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unit not found")
        return UnitResponse.model_validate(unit)

    async def delete_unit(self, id: str) -> None:
        success, msg = await self._svc.delete_unit(id)
        if not success:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=msg)
        await self._svc.delete(id)

    async def list_units(self, skip: int = 0, limit: int = 100) -> list[UnitResponse]:
        units = await self._svc.get_all(skip=skip, limit=limit)
        return [UnitResponse.model_validate(u) for u in units]

    async def list_units_with_count(self) -> list[dict]:
        """Returns units with product count for admin UI."""
        return await self._svc.get_units_with_count()
