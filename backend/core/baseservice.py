"""
Generic async service — depends on a BaseRepo (dependency injection).
"""
from typing import Generic, TypeVar, Sequence

from core.baserepo import BaseRepo

Model = TypeVar("Model")


class BaseService(Generic[Model]):
    """
    Subclass and inject a concrete repo in __init__:

        class UserService(BaseService[User]):
            def __init__(self, repo: UserRepo):
                self._repo = repo
    """

    def __init__(self, repo: BaseRepo[Model]):
        self._repo = repo

    async def get_by_id(self, id: str):
        return await self._repo.get_by_id(id)

    async def get_all(self, skip: int = 0, limit: int = 100) -> Sequence[Model]:
        return await self._repo.get_all(skip=skip, limit=limit)

    async def create(self, **kwargs):
        return await self._repo.create(**kwargs)

    async def update(self, id: str, **kwargs):
        return await self._repo.update(id, **kwargs)

    async def delete(self, id: str) -> bool:
        return await self._repo.delete(id)
