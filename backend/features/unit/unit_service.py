"""
UnitService — business logic layer.
"""
from core.baseservice import BaseService
from features.models import Unit
from features.unit.unit_repo import UnitRepo
from features.unit.unit_schema import UnitCreate, UnitUpdate


class UnitService(BaseService[Unit]):
    """Depends on UnitRepo (injected via container)."""

    def __init__(self, repo: UnitRepo):
        super().__init__(repo)
        self._repo: UnitRepo = repo

    async def create_unit(self, data: UnitCreate) -> Unit:
        if await self._repo.exists_by_name(data.name):
            raise ValueError(f"Unit '{data.name}' already exists")
        return await self._repo.create(**data.model_dump())

    async def update_unit(self, id: str, data: UnitUpdate) -> Unit | None:
        payload = data.model_dump(exclude_unset=True)
        if not payload:
            return await self._repo.get_by_id(id)
        # Check for duplicate name
        if "name" in payload and payload["name"]:
            existing = await self._repo.get_by_name(payload["name"])
            if existing and existing.id != id:
                raise ValueError(f"Unit '{payload['name']}' already exists")
        return await self._repo.update(id, **payload)

    async def delete_unit(self, id: str) -> tuple[bool, str]:
        """
        Delete a unit if it's not referenced by any ProductUnit.
        Returns (success, error_message).
        """
        if await self._repo.is_used_by_product_units(id):
            return False, "Unit is referenced by existing products"
        deleted = await self._repo.delete(id)
        return deleted, ""

    async def get_units_with_count(self, skip: int = 0, limit: int = 100) -> list[dict]:
        return await self._repo.get_with_product_count(skip=skip, limit=limit)
