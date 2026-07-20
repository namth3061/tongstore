"""
Concrete OrderRepository.
"""
from datetime import datetime
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from config.enum.enum_product import OrderStatus
from core.baserepo import BaseRepo
from features.models import Order, OrderItem, Product


class OrderRepo(BaseRepo[Order]):
    """Inherits generic CRUD; adds order-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, Order)

    async def get_with_items(self, id: str) -> Order | None:
        stmt = (
            select(Order)
            .where(Order.id == id, Order.deleted_at.is_(None))
            .options(
                selectinload(Order.items).selectinload(OrderItem.product),
                selectinload(Order.items).selectinload(OrderItem.unit),
                selectinload(Order.customer),
            )
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_all_with_items(self, skip: int = 0, limit: int = 100) -> list[Order]:
        stmt = (
            select(Order)
            .where(Order.deleted_at.is_(None))
            .options(
                selectinload(Order.items).selectinload(OrderItem.product),
                selectinload(Order.items).selectinload(OrderItem.unit),
            )
            .order_by(Order.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def get_by_customer(self, customer_id: str, skip: int = 0, limit: int = 50) -> list[Order]:
        stmt = (
            select(Order)
            .where(Order.customer_id == customer_id, Order.deleted_at.is_(None))
            .options(
                selectinload(Order.items).selectinload(OrderItem.product),
                selectinload(Order.items).selectinload(OrderItem.unit),
            )
            .order_by(Order.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def get_by_phone(self, phone_core9: str, limit: int = 50) -> list[Order]:
        """
        Public tracking: match on the LAST 9 digits after stripping all separators,
        so "+84 91 2409909", "0912409909" and "(091) 240-9909" all match. Eager-loads items.
        """
        if not phone_core9:
            return []
        # Postgres: strip non-digits then compare the last 9 digits (format-agnostic).
        digits_only = func.regexp_replace(Order.customer_phone, "[^0-9]", "", "g")
        stmt = (
            select(Order)
            .where(
                Order.deleted_at.is_(None),
                Order.customer_phone.isnot(None),
                func.right(digits_only, 9) == phone_core9,
            )
            .options(
                selectinload(Order.items).selectinload(OrderItem.product),
                selectinload(Order.items).selectinload(OrderItem.unit),
            )
            .order_by(Order.created_at.desc())
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def update_status(self, id: str, status: OrderStatus) -> Order | None:
        """Update status, then reload with items/eager-loaded relations for the response."""
        await self.update(id, status=status)
        return await self.get_with_items(id)

    async def update_shipping(
        self,
        id: str,
        customer_name: str | None = None,
        customer_phone: str | None = None,
        customer_address: str | None = None,
    ) -> Order | None:
        """Update shipping contact fields."""
        kwargs = {}
        if customer_name is not None:
            kwargs["customer_name"] = customer_name
        if customer_phone is not None:
            kwargs["customer_phone"] = customer_phone
        if customer_address is not None:
            kwargs["customer_address"] = customer_address
        return await self.update(id, **kwargs) if kwargs else await self.get_by_id(id)

    async def decrement_stock(self, product_id: str, quantity: int) -> None:
        """Decrease product stock, floored at 0."""
        stmt = (
            update(Product)
            .where(Product.id == product_id)
            .values(stock_quantity=func.greatest(Product.stock_quantity - quantity, 0))
        )
        await self._session.execute(stmt)
        await self._session.flush()

    async def increment_stock(self, product_id: str, quantity: int) -> None:
        """Increase product stock."""
        stmt = (
            update(Product)
            .where(Product.id == product_id)
            .values(stock_quantity=Product.stock_quantity + quantity)
        )
        await self._session.execute(stmt)
        await self._session.flush()

    async def create_order_with_items(
        self,
        items: list[dict],
        subtotal: int,
        tax: int,
        total: int,
        customer_name: str | None = None,
        customer_phone: str | None = None,
        customer_address: str | None = None,
        customer_id: str | None = None,
        status: OrderStatus = OrderStatus.CONFIRMED,
    ) -> Order:
        order = Order(
            subtotal=subtotal,
            tax=tax,
            total=total,
            customer_name=customer_name,
            customer_phone=customer_phone,
            customer_address=customer_address,
            customer_id=customer_id,
            status=status,
        )
        self._session.add(order)
        await self._session.flush()

        for item_data in items:
            order_item = OrderItem(order_id=order.id, **item_data)
            self._session.add(order_item)

        await self._session.flush()
        await self._session.refresh(order)
        return order

    async def soft_delete(self, id: str) -> bool:
        """Soft delete — sets deleted_at timestamp, hides order from all queries."""
        stmt = (
            update(Order)
            .where(Order.id == id, Order.deleted_at.is_(None))
            .values(deleted_at=func.now())
        )
        result = await self._session.execute(stmt)
        return result.rowcount > 0

    # Alias so callers using the old .delete() name still work
    async def delete(self, id: str) -> bool:
        return await self.soft_delete(id)

    async def replace_items(self, order_id: str, items: list[dict]) -> None:
        """Delete all existing items for an order, then insert new ones."""
        from sqlalchemy import delete as sql_delete

        # Remove old items
        await self._session.execute(
            sql_delete(OrderItem).where(OrderItem.order_id == order_id)
        )
        # Insert new items
        for item_data in items:
            self._session.add(OrderItem(order_id=order_id, **item_data))
        await self._session.flush()

    async def admin_list_orders(
        self,
        skip: int = 0,
        limit: int = 20,
        status_filter: str | None = None,
        customer_id: str | None = None,
        from_date: str | None = None,
        to_date: str | None = None,
        search: str | None = None,
    ) -> tuple[list[Order], int]:
        """Full-featured admin order list with filters and pagination."""
        stmt = (
            select(Order)
            .where(Order.deleted_at.is_(None))
            .options(
                selectinload(Order.items).selectinload(OrderItem.product),
                selectinload(Order.items).selectinload(OrderItem.unit),
                selectinload(Order.customer),
            )
        )
        count_stmt = select(func.count(Order.id)).where(Order.deleted_at.is_(None))

        if status_filter:
            stmt = stmt.where(Order.status == status_filter)
            count_stmt = count_stmt.where(Order.status == status_filter)
        if customer_id:
            stmt = stmt.where(Order.customer_id == customer_id)
            count_stmt = count_stmt.where(Order.customer_id == customer_id)
        if from_date:
            try:
                dt = datetime.fromisoformat(from_date)
                stmt = stmt.where(Order.created_at >= dt)
                count_stmt = count_stmt.where(Order.created_at >= dt)
            except ValueError:
                pass
        if to_date:
            try:
                dt = datetime.fromisoformat(to_date)
                # inclusive end-of-day
                stmt = stmt.where(Order.created_at <= dt)
                count_stmt = count_stmt.where(Order.created_at <= dt)
            except ValueError:
                pass
        if search:
            q = f"%{search.lower()}%"
            stmt = stmt.where(
                func.concat_ws(" ", Order.customer_name, Order.customer_phone)
                .ilike(q)
            )
            count_stmt = count_stmt.where(
                func.concat_ws(" ", Order.customer_name, Order.customer_phone)
                .ilike(q)
            )

        stmt = stmt.order_by(Order.created_at.desc()).offset(skip).limit(limit)

        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0

        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total
