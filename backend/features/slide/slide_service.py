"""
SlideService — business logic layer.
"""
from core.baseservice import BaseService
from features.slide_model import Slide
from features.slide.slide_repo import SlideRepo
from features.slide.slide_schema import SlideCreate, SlideUpdate


class SlideService(BaseService[Slide]):
    """Depends on SlideRepo (injected via container)."""

    def __init__(self, repo: SlideRepo):
        super().__init__(repo)
        self._repo: SlideRepo = repo

    async def get_filtered(
        self,
        skip: int = 0,
        limit: int = 100,
        active_only: bool = False,
    ) -> tuple[list[Slide], int]:
        return await self._repo.get_filtered(
            skip=skip,
            limit=limit,
            active_only=active_only,
        )

    async def get_active(self) -> list[Slide]:
        return await self._repo.get_active()

    async def create_slide(self, data: SlideCreate) -> Slide:
        return await self._repo.create(**data.model_dump())

    async def update_slide(self, id: str, data: SlideUpdate) -> Slide | None:
        payload = data.model_dump(exclude_unset=True)
        if not payload:
            return await self._repo.get_by_id(id)
        return await self._repo.update(id, **payload)
