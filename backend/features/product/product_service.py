"""
ProductService — business logic layer.
"""
from config.helper import slugify_vietnamese
from core.baseservice import BaseService
from features.models import Product, ProductUnit
from features.product.product_repo import ProductRepo
from features.product.product_schema import ProductCreate, ProductUpdate
from tasks.product_tasks import sync_stock


class ProductUnitQuantityMismatchError(ValueError):
    """Raised when sum(quantity_per_unit) does not match product stock_quantity."""

class ProductUnitPayloadError(ValueError):
    """Raised when product_units payload is structurally invalid."""


class ProductService(BaseService[Product]):
    """Depends on ProductRepo (injected via container)."""

    @staticmethod
    def _ensure_product_units_payload_valid(units: list, require_default: bool = True) -> None:
        if not units:
            raise ProductUnitPayloadError("Trường product_units phải có ít nhất 1 phần tử.")

        unit_ids = [getattr(u, "unit_id", None) if not isinstance(u, dict) else u.get("unit_id") for u in units]
        if any(not uid for uid in unit_ids):
            raise ProductUnitPayloadError("Mỗi đơn vị sản phẩm phải có unit_id.")
        if len(set(unit_ids)) != len(unit_ids):
            raise ProductUnitPayloadError("Không cho phép unit_id bị trùng trong product_units.")

        if require_default:
            defaults = [
                bool(getattr(u, "is_default", False)) if not isinstance(u, dict) else bool(u.get("is_default", False))
                for u in units
            ]
            if sum(defaults) != 1:
                raise ProductUnitPayloadError("Phải có đúng một đơn vị sản phẩm được đánh dấu mặc định.")

    @staticmethod
    def _ensure_unit_quantity_matches_stock(
        stock_quantity: int,
        unit_quantities: list[int],
    ) -> None:
        """
        Business rule:
        total quantity_per_unit of all units for a product must equal stock_quantity.
        """
        total_units = sum(unit_quantities)
        if total_units != stock_quantity:
            raise ProductUnitQuantityMismatchError(
                f"Tổng số lượng quy đổi ({total_units}) phải bằng tồn kho sản phẩm ({stock_quantity})."
            )

    def __init__(self, repo: ProductRepo):
        super().__init__(repo)
        self._repo: ProductRepo = repo

    @staticmethod
    def _enqueue_quantity_sync(product: Product) -> None:
        """Push a 'product' sync task to update stock_quantity + per-unit quantities."""
        try:
            sync_stock.delay(
                action="product",
                product_id=product.id,
                units=[
                    {
                        "unit_id": pu.unit_id,
                        "quantity": int(pu.quantity_per_unit or 1),
                    }
                    for pu in (product.product_units or [])
                ],
            )
        except Exception as exc:
            # Do not fail API request if queue is unavailable.
            print(f"[celery] enqueue stock.sync (product) failed: {exc}")

    @staticmethod
    def enqueue_stock_adjust(product_id: str, action: str, units: list[dict]) -> None:
        """
        Push an order-related stock adjustment task.

        Args:
            product_id: product to adjust
            action: "order_create" | "order_edit" | "order_delete"
            units: list of {"unit_id": str, "quantity": int} where quantity
                   is the delta (positive = restore, negative = decrement)
        """
        try:
            sync_stock.delay(action=action, product_id=product_id, units=units)
        except Exception as exc:
            print(f"[celery] enqueue stock.sync ({action}) failed: {exc}")

    async def list_filtered(
        self,
        category_id: str | None = None,
        search: str | None = None,
        brand: str | None = None,
        price_min: int | None = None,
        price_max: int | None = None,
        sort: str | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> tuple[list[Product], int]:
        return await self._repo.list_filtered(
            category_id=category_id,
            search=search,
            brand=brand,
            price_min=price_min,
            price_max=price_max,
            sort=sort,
            page=page,
            page_size=page_size,
        )

    async def list_filtered_admin(
        self,
        category_id: str | None = None,
        search: str | None = None,
        brand: str | None = None,
        price_min: int | None = None,
        price_max: int | None = None,
        sort: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Product], int]:
        return await self._repo.list_filtered_admin(
            category_id=category_id,
            search=search,
            brand=brand,
            price_min=price_min,
            price_max=price_max,
            sort=sort,
            page=page,
            page_size=page_size,
        )

    async def get_by_slug(self, slug: str) -> Product | None:
        return await self._repo.get_by_slug(slug)

    async def get_by_category(
        self, category_id: str, skip: int = 0, limit: int = 100
    ) -> list[Product]:
        return await self._repo.get_by_category(category_id, skip, limit)

    async def search_products(
        self, query: str, category_id: str | None = None,
        skip: int = 0, limit: int = 50
    ) -> list[Product]:
        return await self._repo.search(query, category_id, skip, limit)

    async def _unique_slug(self, base_slug: str, exclude_id: str | None = None) -> str:
        """Return a unique slug, appending -2, -3, … if needed."""
        counter = 1
        slug = base_slug
        while True:
            existing = await self._repo.get_by_slug(slug)
            if existing is None:
                return slug
            if exclude_id and existing.id == exclude_id:
                return slug
            counter += 1
            slug = f"{base_slug}-{counter}"

    async def create_product(self, data: ProductCreate) -> Product:
        self._ensure_product_units_payload_valid(data.product_units, require_default=True)

        # Validate product_units total quantity rule
        self._ensure_unit_quantity_matches_stock(
            stock_quantity=data.stock_quantity,
            unit_quantities=[pu.quantity_per_unit for pu in data.product_units],
        )

        # Auto-generate unique slug from name
        slug = await self._unique_slug(slugify_vietnamese(data.name))
        payload = data.model_dump(exclude={"product_units", "media_items"})
        payload["slug"] = slug
        product = await self._repo.create(**payload)

        # Create product_units
        for pu_data in data.product_units:
            await self._repo.add_product_unit(
                product_id=product.id,
                unit_default_id=pu_data.unit_default_id or pu_data.unit_id,
                unit_id=pu_data.unit_id,
                quantity_per_unit=pu_data.quantity_per_unit,
                is_default=pu_data.is_default,
            )

        # Create media in same DB transaction when provided
        if data.media_items:
            media_payload = []
            for idx, media in enumerate(data.media_items):
                media_payload.append(
                    {
                        "url": media.url,
                        "type": media.type,
                        "alt_text": media.alt_text,
                        "position": media.position if media.position > 0 else idx,
                        "is_active": media.is_active,
                    }
                )
            await self._repo.bulk_create_media(product.id, media_payload)

        updated = await self._repo.get_by_id_admin(product.id)
        if updated:
            self._enqueue_quantity_sync(updated)
        return updated

    async def update_product(self, id: str, data: ProductUpdate) -> Product | None:
        current = await self._repo.get_by_id_admin(id)
        if not current:
            return None

        update_data = data.model_dump(exclude_unset=True)
        has_product_units = "product_units" in update_data
        product_units = update_data.pop("product_units", None)
        has_media_items = "media_items" in update_data
        media_items = update_data.pop("media_items", None)

        payload = update_data
        if "name" in payload and "slug" not in payload:
            # Auto-regenerate slug if name changed
            payload["slug"] = await self._unique_slug(slugify_vietnamese(payload["name"]), exclude_id=id)

        effective_stock_quantity = payload.get("stock_quantity", current.stock_quantity)
        if has_product_units and product_units is not None:
            self._ensure_product_units_payload_valid(product_units, require_default=True)
            self._ensure_unit_quantity_matches_stock(
                stock_quantity=effective_stock_quantity,
                unit_quantities=[pu["quantity_per_unit"] for pu in product_units],
            )
        elif "stock_quantity" in payload and current.product_units:
            self._ensure_unit_quantity_matches_stock(
                stock_quantity=payload["stock_quantity"],
                unit_quantities=[pu.quantity_per_unit for pu in current.product_units],
            )

        if payload:
            await self._repo.update(id, **payload)

        if has_product_units and product_units is not None:
            await self._repo.replace_product_units(
                id,
                [
                    {
                        "unit_default_id": pu.get("unit_default_id") or pu["unit_id"],
                        "unit_id": pu["unit_id"],
                        "quantity_per_unit": pu["quantity_per_unit"],
                        "is_default": pu["is_default"],
                    }
                    for pu in product_units
                ],
            )

        if has_media_items:
            media_payload = []
            for idx, media in enumerate(media_items or []):
                media_payload.append(
                    {
                        "url": media["url"],
                        "type": media["type"],
                        "alt_text": media.get("alt_text"),
                        "position": media["position"] if media["position"] > 0 else idx,
                        "is_active": media["is_active"],
                    }
                )
            await self._repo.replace_media(id, media_payload)

        updated = await self._repo.get_by_id_admin(id)
        if updated:
            self._enqueue_quantity_sync(updated)
        return updated

    async def get_related(self, product_id: str, category_id: str, limit: int = 20) -> list[Product]:
        return await self._repo.get_related(product_id, category_id, limit)

    async def get_by_id_admin(self, id: str) -> Product | None:
        return await self._repo.get_by_id_admin(id)

    async def has_order_items(self, product_id: str) -> bool:
        """Return True if the product appears in any order_items."""
        return await self._repo.has_order_items(product_id)

    # ── ProductUnit management ─────────────────────────────────────────────────

    async def add_product_unit(
        self,
        product_id: str,
        unit_default_id: str,
        unit_id: str,
        quantity_per_unit: int = 1,
        is_default: bool = False,
    ) -> ProductUnit:
        product = await self._repo.get_by_id_admin(product_id)
        if not product:
            return await self._repo.add_product_unit(
                product_id, unit_default_id, unit_id, quantity_per_unit, is_default
            )

        existing_total = sum((pu.quantity_per_unit or 0) for pu in (product.product_units or []))
        new_total = existing_total + quantity_per_unit
        if new_total != product.stock_quantity:
            raise ProductUnitQuantityMismatchError(
                f"Tổng số lượng quy đổi ({new_total}) phải bằng tồn kho sản phẩm ({product.stock_quantity})."
            )

        created = await self._repo.add_product_unit(
            product_id, unit_default_id, unit_id, quantity_per_unit, is_default
        )
        refreshed = await self._repo.get_by_id_admin(product_id)
        if refreshed:
            self._enqueue_quantity_sync(refreshed)
        return created

    async def update_product_unit(
        self,
        product_id: str,
        unit_id: str,
        quantity_per_unit: int | None = None,
        is_default: bool | None = None,
    ) -> ProductUnit | None:
        if quantity_per_unit is not None:
            product = await self._repo.get_by_id_admin(product_id)
            if product and product.product_units:
                current_total = sum((pu.quantity_per_unit or 0) for pu in product.product_units)
                current_pu = next((pu for pu in product.product_units if pu.unit_id == unit_id), None)
                if current_pu is not None:
                    new_total = current_total - (current_pu.quantity_per_unit or 0) + quantity_per_unit
                    if new_total != product.stock_quantity:
                        raise ProductUnitQuantityMismatchError(
                            f"Tổng số lượng quy đổi ({new_total}) phải bằng tồn kho sản phẩm ({product.stock_quantity})."
                        )

        updated = await self._repo.update_product_unit(
            product_id, unit_id, quantity_per_unit, is_default
        )
        refreshed = await self._repo.get_by_id_admin(product_id)
        if refreshed:
            self._enqueue_quantity_sync(refreshed)
        return updated

    async def delete_product_unit(self, product_id: str, unit_id: str) -> bool:
        product = await self._repo.get_by_id_admin(product_id)
        if product and product.product_units:
            remain_quantities = [
                pu.quantity_per_unit
                for pu in product.product_units
                if pu.unit_id != unit_id
            ]
            self._ensure_unit_quantity_matches_stock(
                stock_quantity=product.stock_quantity,
                unit_quantities=remain_quantities,
            )
        deleted = await self._repo.delete_product_unit(product_id, unit_id)
        if deleted:
            refreshed = await self._repo.get_by_id_admin(product_id)
            if refreshed:
                self._enqueue_quantity_sync(refreshed)
        return deleted
