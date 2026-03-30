"""
Concrete ProductRepository.
"""
from sqlalchemy import select, func, or_, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from core.baserepo import BaseRepo
from features.models import Product, ProductUnit, ProductMedia


class ProductRepo(BaseRepo[Product]):
    """Inherits generic CRUD; adds product-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, Product)

    async def get_by_id(self, id: str) -> Product | None:
        """Public fetch — eager-loads media (async session cannot lazy-load)."""
        stmt = (
            select(Product)
            .where(Product.id == id, Product.deleted_at.is_(None))
            .options(
                selectinload(Product.media),
                selectinload(Product.category),
                selectinload(Product.product_units).selectinload(ProductUnit.unit),
            )
        )
        result = await self._session.execute(stmt)
        return result.scalars().first()

    # ── Full-featured list with filter / sort / pagination ───────────────────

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
        # ── Base query ────────────────────────────────────────────────────────
        # Lọc theo sell_price = round(price * (1 - discount_percent / 100))
        sell_price_expr = case(
            (Product.discount_percent > 0, func.round(Product.price * (1 - Product.discount_percent / 100))),
            else_=Product.price,
        ).label("sell_price")

        stmt = select(Product).options(
            selectinload(Product.media),
            selectinload(Product.category),
            selectinload(Product.product_units).selectinload(ProductUnit.unit),
        )
        count_stmt = select(func.count(Product.id))

        # ── Filters ───────────────────────────────────────────────────────────
        if category_id:
            stmt = stmt.where(Product.category_id == category_id)
            count_stmt = count_stmt.where(Product.category_id == category_id)
        if brand:
            stmt = stmt.where(Product.brand.ilike(f"%{brand}%"))
            count_stmt = count_stmt.where(Product.brand.ilike(f"%{brand}%"))
        if search:
            q = f"%{search.lower()}%"
            stmt = stmt.where(or_(Product.name.ilike(q), Product.brand.ilike(q)))
            count_stmt = count_stmt.where(or_(Product.name.ilike(q), Product.brand.ilike(q)))
        if price_min is not None:
            stmt = stmt.where(sell_price_expr >= price_min)
            count_stmt = count_stmt.where(sell_price_expr >= price_min)
        if price_max is not None:
            stmt = stmt.where(sell_price_expr <= price_max)
            count_stmt = count_stmt.where(sell_price_expr <= price_max)

        # ── Sort ──────────────────────────────────────────────────────────────
        match sort:
            case "price_asc":
                stmt = stmt.order_by(sell_price_expr.asc())
            case "price_desc":
                stmt = stmt.order_by(sell_price_expr.desc())
            case "name_asc":
                stmt = stmt.order_by(Product.name.asc())
            case "newest":
                stmt = stmt.order_by(Product.created_at.desc())
            case _:
                stmt = stmt.order_by(Product.created_at.desc())

        # ── Total count ───────────────────────────────────────────────────────
        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0

        # ── Pagination ─────────────────────────────────────────────────────────
        offset = (page - 1) * page_size
        stmt = stmt.offset(offset).limit(page_size)

        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total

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
        """Admin list — eager-loads product_units + unit relationship."""
        sell_price_expr = case(
            (Product.discount_percent > 0, func.round(Product.price * (1 - Product.discount_percent / 100))),
            else_=Product.price,
        ).label("sell_price")

        # Import here to avoid circular imports
        from features.models import ProductUnit
        stmt = (
            select(Product)
            .options(
                selectinload(Product.category),
                selectinload(Product.product_units).selectinload(ProductUnit.unit),
                selectinload(Product.product_units).selectinload(ProductUnit.unit_default),
                selectinload(Product.media),
            )
        )
        count_stmt = select(func.count(Product.id))

        if category_id:
            stmt = stmt.where(Product.category_id == category_id)
            count_stmt = count_stmt.where(Product.category_id == category_id)
        if brand:
            stmt = stmt.where(Product.brand.ilike(f"%{brand}%"))
            count_stmt = count_stmt.where(Product.brand.ilike(f"%{brand}%"))
        if search:
            q = f"%{search.lower()}%"
            stmt = stmt.where(or_(Product.name.ilike(q), Product.brand.ilike(q)))
            count_stmt = count_stmt.where(or_(Product.name.ilike(q), Product.brand.ilike(q)))
        if price_min is not None:
            stmt = stmt.where(sell_price_expr >= price_min)
            count_stmt = count_stmt.where(sell_price_expr >= price_min)
        if price_max is not None:
            stmt = stmt.where(sell_price_expr <= price_max)
            count_stmt = count_stmt.where(sell_price_expr <= price_max)

        match sort:
            case "price_asc":
                stmt = stmt.order_by(sell_price_expr.asc())
            case "price_desc":
                stmt = stmt.order_by(sell_price_expr.desc())
            case "name_asc":
                stmt = stmt.order_by(Product.name.asc())
            case "newest":
                stmt = stmt.order_by(Product.created_at.desc())
            case _:
                stmt = stmt.order_by(Product.created_at.desc())

        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0

        offset = (page - 1) * page_size
        stmt = stmt.offset(offset).limit(page_size)

        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total

    async def get_by_category(
        self, category_id: str, skip: int = 0, limit: int = 100
    ) -> list[Product]:
        stmt = (
            select(Product)
            .where(Product.category_id == category_id)
            .offset(skip)
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def search(
        self, query: str, category_id: str | None = None,
        skip: int = 0, limit: int = 100
    ) -> list[Product]:
        q = query.lower()
        stmt = (
            select(Product)
            .where(or_(Product.name.ilike(f"%{q}%"), Product.brand.ilike(f"%{q}%")))
            .where(Product.category_id == category_id if category_id else True)
            .offset(skip)
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def get_related(
        self, product_id: str, category_id: str, limit: int = 20
    ) -> list[Product]:
        stmt = (
            select(Product)
            .where(Product.category_id == category_id)
            .where(Product.id != product_id)
            .where(Product.deleted_at.is_(None))
            .options(
                selectinload(Product.media),
                selectinload(Product.category),
                selectinload(Product.product_units).selectinload(ProductUnit.unit),
            )
            .order_by(func.random())
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def get_by_id_admin(self, id: str) -> Product | None:
        """Get product by id with product_units and media eagerly loaded."""
        stmt = (
            select(Product)
            .where(Product.id == id)
            .options(
                selectinload(Product.category),
                selectinload(Product.product_units).selectinload(ProductUnit.unit),
                selectinload(Product.product_units).selectinload(ProductUnit.unit_default),
                selectinload(Product.media),
            )
        )
        result = await self._session.execute(stmt)
        return result.scalars().first()

    async def has_order_items(self, product_id: str) -> bool:
        """Return True if the product is referenced in any order_items."""
        from features.models import OrderItem
        stmt = select(func.count()).where(OrderItem.product_id == product_id)
        result = await self._session.execute(stmt)
        return result.scalar() > 0

    async def get_product_unit(self, product_id: str, unit_id: str) -> ProductUnit | None:
        """Return a specific ProductUnit row, or None if not found."""
        stmt = select(ProductUnit).where(
            ProductUnit.product_id == product_id,
            ProductUnit.unit_id == unit_id,
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_product_unit_for_update(
        self, product_id: str, unit_id: str
    ) -> ProductUnit | None:
        """Return a specific ProductUnit row with a row-level lock (SELECT FOR UPDATE).

        This prevents race conditions where two concurrent requests both read
        stock = 1, pass the "qty >= order" check, then both decrement —
        leaving stock negative or over-committed.
        The lock is held until the transaction commits or rolls back.
        """
        stmt = (
            select(ProductUnit)
            .where(ProductUnit.product_id == product_id, ProductUnit.unit_id == unit_id)
            .with_for_update()
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_slug(self, slug: str) -> Product | None:
        stmt = (
            select(Product)
            .where(Product.slug == slug)
            .where(Product.deleted_at.is_(None))
            .options(
                selectinload(Product.category),
                selectinload(Product.product_units).selectinload(ProductUnit.unit),
                selectinload(Product.product_units).selectinload(ProductUnit.unit_default),
                selectinload(Product.media),
            )
        )
        result = await self._session.execute(stmt)
        # Use scalars().first() so ORM loader options (selectinload) apply correctly in async.
        return result.scalars().first()

    # ── ProductUnit operations ─────────────────────────────────────────────────

    async def add_product_unit(
        self,
        product_id: str,
        unit_default_id: str,
        unit_id: str,
        quantity_per_unit: int = 1,
        is_default: bool = False,
    ) -> ProductUnit:
        """Add a ProductUnit row."""
        from features.models import ProductUnit
        pu = ProductUnit(
            product_id=product_id,
            unit_default_id=unit_default_id,
            unit_id=unit_id,
            quantity_per_unit=quantity_per_unit,
            is_default=is_default,
        )
        self._session.add(pu)
        await self._session.flush()
        await self._session.refresh(pu)
        return pu

    async def bulk_create_media(self, product_id: str, items: list[dict]) -> list[ProductMedia]:
        """Insert multiple media rows for a product in current transaction."""
        instances = [
            ProductMedia(
                product_id=product_id,
                url=item["url"],
                type=item.get("type", "image"),
                alt_text=item.get("alt_text"),
                position=item.get("position", 0),
                is_active=item.get("is_active", True),
            )
            for item in items
        ]
        self._session.add_all(instances)
        await self._session.flush()
        for inst in instances:
            await self._session.refresh(inst)
        return instances

    async def replace_media(self, product_id: str, items: list[dict]) -> list[ProductMedia]:
        """Replace all media rows of a product in current transaction."""
        from sqlalchemy import delete

        await self._session.execute(
            delete(ProductMedia).where(ProductMedia.product_id == product_id)
        )
        if not items:
            return []
        return await self.bulk_create_media(product_id, items)

    async def replace_product_units(self, product_id: str, items: list[dict]) -> list[ProductUnit]:
        """Replace all product_units rows of a product in current transaction."""
        from sqlalchemy import delete

        await self._session.execute(
            delete(ProductUnit).where(ProductUnit.product_id == product_id)
        )

        instances: list[ProductUnit] = []
        for item in items:
            pu = ProductUnit(
                product_id=product_id,
                unit_default_id=item["unit_default_id"],
                unit_id=item["unit_id"],
                quantity_per_unit=item.get("quantity_per_unit", 1),
                is_default=item.get("is_default", False),
            )
            self._session.add(pu)
            instances.append(pu)

        await self._session.flush()
        for inst in instances:
            await self._session.refresh(inst)
        return instances

    async def update_product_unit(
        self,
        product_id: str,
        unit_id: str,
        quantity_per_unit: int | None = None,
        is_default: bool | None = None,
    ) -> ProductUnit | None:
        """Update a ProductUnit row by product_id + unit_id."""
        stmt = (
            select(ProductUnit)
            .where(ProductUnit.product_id == product_id)
            .where(ProductUnit.unit_id == unit_id)
        )
        result = await self._session.execute(stmt)
        pu = result.scalar_one_or_none()
        if not pu:
            return None
        if quantity_per_unit is not None:
            pu.quantity_per_unit = quantity_per_unit
        if is_default is not None:
            pu.is_default = is_default
        await self._session.flush()
        await self._session.refresh(pu)
        return pu

    async def delete_product_unit(self, product_id: str, unit_id: str) -> bool:
        """Delete a ProductUnit row by product_id + unit_id."""
        from sqlalchemy import delete
        stmt = delete(ProductUnit).where(
            ProductUnit.product_id == product_id,
            ProductUnit.unit_id == unit_id,
        )
        result = await self._session.execute(stmt)
        return result.rowcount > 0
