"""
InventoryRepository — stock management queries.
"""
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from features.models import Product, StockAdjustment, Category, ProductUnit, Unit


class InventoryRepo:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def list_with_stock(
        self,
        low_stock: bool | None = None,
        category_id: str | None = None,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[Product], int]:
        """List products with stock info for the inventory page."""
        stmt = select(Product).options(selectinload(Product.category))
        count_stmt = select(func.count(Product.id))

        if low_stock is not None:
            # Default threshold = 10; callers should pass a threshold if needed
            threshold = 10
            if low_stock:
                stmt = stmt.where(Product.stock_quantity <= threshold)
                count_stmt = count_stmt.where(Product.stock_quantity <= threshold)
            else:
                stmt = stmt.where(Product.stock_quantity > threshold)
                count_stmt = count_stmt.where(Product.stock_quantity > threshold)
        if category_id:
            stmt = stmt.where(Product.category_id == category_id)
            count_stmt = count_stmt.where(Product.category_id == category_id)
        if search:
            q = f"%{search.lower()}%"
            stmt = stmt.where(
                func.concat_ws(" ", Product.name, Product.brand).ilike(q)
            )
            count_stmt = count_stmt.where(
                func.concat_ws(" ", Product.name, Product.brand).ilike(q)
            )

        stmt = stmt.order_by(Product.stock_quantity.asc()).offset(skip).limit(limit)
        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0
        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total

    async def get_product_stock(self, product_id: str) -> int | None:
        """Return current stock for a product, or None if not found."""
        stmt = select(Product.stock_quantity).where(Product.id == product_id)
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_product_unit_quantity(self, product_id: str, unit_id: str) -> int | None:
        """Return current quantity_per_unit for a product unit, or None if not found."""
        stmt = select(ProductUnit.quantity_per_unit).where(
            ProductUnit.product_id == product_id,
            ProductUnit.unit_id == unit_id,
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def is_custom_unit(self, product_id: str, unit_id: str) -> bool:
        """Return True when selected product unit belongs to custom unit type."""
        stmt = (
            select(Unit.type)
            .join(ProductUnit, ProductUnit.unit_id == Unit.id)
            .where(ProductUnit.product_id == product_id, ProductUnit.unit_id == unit_id)
        )
        result = await self._session.execute(stmt)
        unit_type = result.scalar_one_or_none()
        return (unit_type or "").lower() == "custom"

    async def adjust_stock(
        self,
        product_id: str,
        adjustment_type: str,
        quantity: int,
        admin_id: str,
        unit_name: str | None = None,
        quantity_per_unit: int | None = None,
        note: str | None = None,
    ) -> tuple[int, int] | None:
        """
        Apply a stock adjustment and log it.
        Returns (stock_before, stock_after) or None if product not found.

        Types:
          IMPORT    → stock_quantity += quantity
          EXPORT    → stock_quantity = max(0, stock_quantity - quantity)
          CORRECTION → stock_quantity = quantity (absolute)
        """
        product = await self._session.get(Product, product_id)
        if not product:
            return None

        stock_before = product.stock_quantity
        applied_quantity = quantity
        normalized_unit_name = (unit_name or "").strip() or None
        normalized_qpu = quantity_per_unit or 1

        if adjustment_type == "IMPORT":
            applied_quantity = quantity * normalized_qpu
            stock_after = stock_before + applied_quantity
        elif adjustment_type == "EXPORT":
            stock_after = max(0, stock_before - quantity)
        elif adjustment_type == "CORRECTION":
            stock_after = quantity
        else:
            raise ValueError(f"Unknown adjustment type: {adjustment_type}")

        merged_note = (note or "").strip()
        if adjustment_type == "IMPORT":
            import_meta = f"unit={normalized_unit_name or product.default_unit};quantity_per_unit={normalized_qpu};input_quantity={quantity}"
            merged_note = f"{merged_note} | {import_meta}" if merged_note else import_meta

        # Update product stock
        await self._session.execute(
            update(Product)
            .where(Product.id == product_id)
            .values(stock_quantity=stock_after)
        )

        # Log the adjustment
        adjustment = StockAdjustment(
            product_id=product_id,
            admin_id=admin_id,
            type=adjustment_type,
            quantity_delta=applied_quantity if adjustment_type == "IMPORT" else quantity,
            stock_before=stock_before,
            stock_after=stock_after,
            note=merged_note or None,
        )
        self._session.add(adjustment)
        await self._session.flush()
        return stock_before, stock_after

    async def get_adjustment_history(
        self,
        product_id: str,
        skip: int = 0,
        limit: int = 50,
    ) -> list[StockAdjustment]:
        """Return adjustment history for a product."""
        stmt = (
            select(StockAdjustment)
            .where(StockAdjustment.product_id == product_id)
            .order_by(StockAdjustment.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())
