"""
CategoryService — business logic layer.
"""
from config.helper import slugify_vietnamese
from core.baseservice import BaseService
from features.models import Category
from features.category.category_repo import CategoryRepo
from features.category.category_schema import CategoryCreate, CategoryUpdate


class CategoryService(BaseService[Category]):
    """Depends on CategoryRepo (injected via container)."""

    def __init__(self, repo: CategoryRepo):
        super().__init__(repo)
        self._repo: CategoryRepo = repo

    async def get_by_slug(self, slug: str) -> Category | None:
        return await self._repo.get_by_slug(slug)

    async def _unique_slug(self, base_slug: str, exclude_id: str | None = None) -> str:
        """Return a unique slug, appending -2, -3, … if needed."""
        slug = base_slug
        counter = 1
        while True:
            existing = await self._repo.get_by_slug(slug)
            if existing is None:
                return slug
            if exclude_id and existing.id == exclude_id:
                return slug
            counter += 1
            slug = f"{base_slug}-{counter}"

    async def create_category(self, data: CategoryCreate) -> Category:
        # Auto-generate slug from name if not provided
        slug = data.slug if data.slug else slugify_vietnamese(data.name)
        if not slug:
            slug = slugify_vietnamese(data.name)
        slug = await self._unique_slug(slug)
        return await self._repo.create(
            name=data.name,
            slug=slug,
            title=data.title,
        )

    async def update_category(self, id: str, data: CategoryUpdate) -> Category | None:
        payload = data.model_dump(exclude_unset=True)
        if not payload:
            return await self._repo.get_by_id(id)
        # Regenerate slug if name changed and slug not explicitly set
        if "name" in payload and "slug" not in payload:
            new_base = slugify_vietnamese(payload["name"])
            payload["slug"] = await self._unique_slug(new_base, exclude_id=id)
        return await self._repo.update(id, **payload)

    async def get_filtered(self, skip: int = 0, limit: int = 100) -> tuple[list[Category], int]:
        return await self._repo.get_filtered(skip=skip, limit=limit)

    async def delete_category(self, id: str) -> tuple[bool, str]:
        """
        Delete a category if it has no products.
        Returns (success, error_message).
        """
        # Check existence first
        existing = await self._repo.get_by_id(id)
        if not existing:
            return False, "NOT_FOUND"
        if await self._repo.has_products(id):
            return False, "Danh mục đang có sản phẩm, không thể xóa."
        # Free unique slug for future categories; row kept for FK history.
        suffix = f"-archived-{existing.id[:8]}"
        max_base = max(1, 100 - len(suffix))
        archived_slug = (existing.slug[:max_base] + suffix)[:100]
        await self._repo.update(id, slug=archived_slug)
        await self._repo.soft_delete(id)
        return True, ""
