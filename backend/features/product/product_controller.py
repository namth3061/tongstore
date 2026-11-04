"""
ProductController — thin layer between router and service.
All public-facing methods return plain dicts (no Pydantic model_validate)
to avoid Pydantic auto-detecting SQLAlchemy relationships.
"""
from fastapi import HTTPException, status

from features.product.product_schema import (
    ProductCreate,
    ProductUpdate,
    ProductUnitInput,
    ProductUnitUpdate,
    ProductUnitResponse,
)
from features.product.product_service import ProductService, ProductUnitQuantityMismatchError
from features.product.product_service import ProductUnitPayloadError


class ProductController:
    """Exposes product-related operations to the router."""

    def __init__(self, service: ProductService):
        self._svc: ProductService = service

    # ── Private helpers ────────────────────────────────────────────────────────

    @staticmethod
    def _product_dict(p, include_admin: bool = False) -> dict:
        base = {
            "id": p.id,
            "name": p.name,
            "slug": p.slug,
            "brand": p.brand,
            "category_id": p.category_id,
            "category_slug": p.category.slug if getattr(p, "category", None) else "",
            "price": p.price,
            "discount_percent": p.discount_percent,
            "sell_price": p.sell_price,
            "image": p.image,
            "description": p.description,
            "tiktok_url": p.tiktok_url,
            "stock_quantity": p.stock_quantity,
            "default_unit": p.default_unit,
            "created_at": p.created_at.isoformat() if p.created_at else "",
            "updated_at": p.updated_at.isoformat() if p.updated_at else "",
            "media": [
                {
                    "id": m.id,
                    "url": m.url,
                    "type": m.type,
                    "alt_text": m.alt_text,
                    "position": m.position,
                }
                for m in sorted((p.media or []), key=lambda x: (x.position, x.created_at))
            ],
            # Storefront: per-size (unit) stock when product_units are loaded
            # unit_id → Unit bán (size custom); unit_default_id → đơn vị gốc (vd. Cái)
            "product_units": [
                {
                    "unit_id": pu.unit_id,
                    "unit_default_id": pu.unit_default_id,
                    "unit_name": pu.unit.name if getattr(pu, "unit", None) else "",
                    "unit_type": pu.unit.type if getattr(pu, "unit", None) else "default",
                    "quantity_per_unit": pu.quantity_per_unit,
                    "is_default": pu.is_default,
                }
                for pu in (p.product_units or [])
            ],
        }
        if include_admin:
            base["cost_price"] = p.cost_price
            base["product_units"] = [
                {
                    "id": pu.id,
                    "unit_default_id": pu.unit_default_id,
                    "unit_id": pu.unit_id,
                    "unit_default_name": pu.unit_default.name if getattr(pu, "unit_default", None) else "",
                    "unit_name": pu.unit.name if pu.unit else "",
                    "unit_type": pu.unit.type if pu.unit else "default",
                    "quantity_per_unit": pu.quantity_per_unit,
                    "is_default": pu.is_default,
                }
                for pu in (p.product_units or [])
            ]
            # Admin gets full media detail including is_active
            base["media"] = [
                {
                    "id": m.id,
                    "url": m.url,
                    "type": m.type,
                    "alt_text": m.alt_text,
                    "position": m.position,
                    "is_active": m.is_active,
                    "created_at": m.created_at.isoformat() if m.created_at else "",
                    "updated_at": m.updated_at.isoformat() if m.updated_at else "",
                }
                for m in sorted((p.media or []), key=lambda x: (x.position, x.created_at))
            ]
        return base

    # ── Public endpoints (return dict, not Pydantic model) ───────────────────

    async def list_products(
        self,
        category_id: str | None = None,
        search: str | None = None,
        brand: str | None = None,
        price_min: int | None = None,
        price_max: int | None = None,
        sort: str | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> dict:
        products, total = await self._svc.list_filtered(
            category_id=category_id,
            search=search,
            brand=brand,
            price_min=price_min,
            price_max=price_max,
            sort=sort,
            page=page,
            page_size=page_size,
        )
        total_pages = (total + page_size - 1) // page_size if total > 0 else 1
        return {
            "data": [self._product_dict(p) for p in products],
            "total": total,
            "page": page,
            "limit": page_size,
            "total_pages": total_pages,
        }

    async def get_product(self, id: str) -> dict:
        product = await self._svc.get_by_id(id)
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm")
        return self._product_dict(product)

    async def get_product_by_slug(self, slug: str) -> dict:
        product = await self._svc.get_by_slug(slug)
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm")
        return self._product_dict(product, include_admin=True)

    async def create_product(self, data: ProductCreate) -> dict:
        try:
            product = await self._svc.create_product(data)
        except ProductUnitQuantityMismatchError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
        except ProductUnitPayloadError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
        return self._product_dict(product, include_admin=True)

    async def update_product(self, id: str, data: ProductUpdate) -> dict:
        try:
            product = await self._svc.update_product(id, data)
        except ProductUnitQuantityMismatchError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
        except ProductUnitPayloadError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm")
        return self._product_dict(product)

    async def delete_product(self, id: str) -> None:
        deleted = await self._svc.delete(id)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm")

    async def get_related(self, product_id: str, limit: int = 20) -> dict:
        product = await self._svc.get_by_id(product_id)
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm")
        related = await self._svc.get_related(product_id, product.category_id, limit)
        return {
            "data": [self._product_dict(p) for p in related],
            "total": len(related),
            "page": 1,
            "limit": limit,
            "total_pages": 1,
        }

    # ── Admin endpoints ───────────────────────────────────────────────────────
    async def admin_delete_check(self, id: str) -> dict:
        """Return whether a product can be deleted (no order items referencing it)."""
        exists = await self._svc.get_by_id(id)
        if not exists:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm")
        has_orders = await self._svc.has_order_items(id)
        return {"product_id": id, "can_delete": not has_orders, "has_orders": has_orders}

    async def get_product_admin(self, id: str) -> dict:
        """Admin detail — includes cost_price and product_units."""
        product = await self._svc.get_by_id_admin(id)
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm")
        return self._product_dict(product, include_admin=True)

    async def list_products_admin(
        self,
        category_id: str | None = None,
        search: str | None = None,
        brand: str | None = None,
        price_min: int | None = None,
        price_max: int | None = None,
        sort: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> dict:
        """Admin list — eager-loads product_units for each product."""
        products, total = await self._svc.list_filtered_admin(
            category_id=category_id,
            search=search,
            brand=brand,
            price_min=price_min,
            price_max=price_max,
            sort=sort,
            page=page,
            page_size=page_size,
        )
        total_pages = (total + page_size - 1) // page_size if total > 0 else 1
        return {
            "data": [self._product_dict(p, include_admin=True) for p in products],
            "total": total,
            "page": page,
            "limit": page_size,
            "total_pages": total_pages,
        }

    # ── ProductUnit management ─────────────────────────────────────────────────

    async def add_product_unit(self, product_id: str, data: ProductUnitInput) -> dict:
        """Add a ProductUnit mapping to a product."""
        # Verify product exists (admin path — need product_units without async lazy-load)
        product = await self._svc.get_by_id_admin(product_id)
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm")
        try:
            pu = await self._svc.add_product_unit(
                product_id=product_id,
                unit_default_id=data.unit_default_id or data.unit_id,
                unit_id=data.unit_id,
                quantity_per_unit=data.quantity_per_unit,
                is_default=data.is_default,
            )
        except ProductUnitQuantityMismatchError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
        return {
            "id": pu.id,
            "unit_default_id": pu.unit_default_id,
            "unit_id": pu.unit_id,
            "quantity_per_unit": pu.quantity_per_unit,
            "is_default": pu.is_default,
        }

    async def update_product_unit(
        self,
        product_id: str,
        unit_id: str,
        data: ProductUnitUpdate,
    ) -> dict:
        """Update a ProductUnit mapping."""
        try:
            pu = await self._svc.update_product_unit(
                product_id=product_id,
                unit_id=unit_id,
                quantity_per_unit=data.quantity_per_unit,
                is_default=data.is_default,
            )
        except ProductUnitQuantityMismatchError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
        if not pu:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn vị quy đổi của sản phẩm")
        return {
            "id": pu.id,
            "unit_id": pu.unit_id,
            "quantity_per_unit": pu.quantity_per_unit,
            "is_default": pu.is_default,
        }

    async def delete_product_unit(self, product_id: str, unit_id: str) -> None:
        """Remove a ProductUnit mapping."""
        try:
            deleted = await self._svc.delete_product_unit(product_id, unit_id)
        except ProductUnitQuantityMismatchError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn vị quy đổi của sản phẩm")
