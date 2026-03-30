"""
CategoryController — thin layer between router and service.
"""
from fastapi import HTTPException, status

from core.basecontroller import BaseController
from features.category.category_schema import (
    CategoryCreate,
    CategoryCreateResponse,
    CategoryResponse,
    CategoriesResponse,
    CategoryUpdate,
)
from features.category.category_service import CategoryService


class CategoryController(BaseController[CategoryService]):
    """Exposes category-related operations to the router."""

    def __init__(self, service: CategoryService):
        super().__init__(service)
        self._svc: CategoryService = service

    async def list_categories(self) -> CategoriesResponse:
        cats = await self._svc.get_all()
        return CategoriesResponse(
            categories=[CategoryResponse.model_validate(c) for c in cats],
            total=len(cats),
        )

    async def get_category(self, category_id: str) -> CategoryResponse:
        cat = await self._svc.get_by_id(category_id)
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy danh mục.")
        return CategoryResponse.model_validate(cat)

    async def get_by_slug(self, slug: str) -> CategoryResponse:
        cat = await self._svc.get_by_slug(slug)
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy danh mục.")
        return CategoryResponse.model_validate(cat)

    async def create_category(self, data: CategoryCreate) -> CategoryCreateResponse:
        try:
            cat = await self._svc.create_category(data)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        return CategoryCreateResponse.model_validate(cat)

    async def update_category(self, id: str, data: CategoryUpdate) -> CategoryResponse:
        cat = await self._svc.update_category(id, data)
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy danh mục.")
        return CategoryResponse.model_validate(cat)

    async def delete_category(self, id: str) -> None:
        """Delete a category — blocked if it has any products (DELETE_BLOCKED)."""
        success, msg = await self._svc.delete_category(id)
        if not success:
            if msg == "NOT_FOUND":
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy danh mục.")
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=msg)
