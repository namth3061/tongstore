"""
DashboardRepository — analytics queries for the admin dashboard.
"""
from datetime import datetime, timedelta, timezone
from sqlalchemy import select, func, case
from sqlalchemy.ext.asyncio import AsyncSession

from core.baserepo import BaseRepo
from features.models import Order, OrderItem, Product, Customer


class DashboardRepo:
    """Analytics queries — not a full CRUD repo."""

    def __init__(self, session: AsyncSession):
        self._session = session

    async def orders_today(self) -> int:
        today = datetime.now(timezone.utc).date()
        tomorrow = today + timedelta(days=1)
        stmt = select(func.count(Order.id)).where(
            Order.created_at >= today,
            Order.created_at < tomorrow,
        )
        result = await self._session.execute(stmt)
        return result.scalar() or 0

    async def revenue_today(self) -> int:
        """Sum of total from DELIVERED orders placed today."""
        today = datetime.now(timezone.utc).date()
        tomorrow = today + timedelta(days=1)
        stmt = select(func.coalesce(func.sum(Order.total), 0)).where(
            Order.status == "delivered",
            Order.created_at >= today,
            Order.created_at < tomorrow,
        )
        result = await self._session.execute(stmt)
        return result.scalar() or 0

    async def total_customers(self) -> int:
        stmt = select(func.count(Customer.id)).where(Customer.status == "active")
        result = await self._session.execute(stmt)
        return result.scalar() or 0

    async def low_stock_count(self, threshold: int = 10) -> int:
        stmt = select(func.count(Product.id)).where(
            Product.stock_quantity <= threshold,
        )
        result = await self._session.execute(stmt)
        return result.scalar() or 0

    async def revenue_series(
        self,
        from_date: datetime,
        to_date: datetime,
        group_by: str = "day",
    ) -> list[dict]:
        """Return revenue grouped by period for charts."""
        # Build the date trunc expression
        if group_by == "month":
            trunc_col = func.date_trunc("month", Order.created_at).label("period")
        elif group_by == "week":
            trunc_col = func.date_trunc("week", Order.created_at).label("period")
        else:  # day
            trunc_col = func.date_trunc("day", Order.created_at).label("period")

        stmt = (
            select(
                trunc_col,
                func.coalesce(func.sum(Order.total), 0).label("revenue"),
            )
            .where(
                Order.status == "delivered",
                Order.created_at >= from_date,
                Order.created_at <= to_date,
            )
            .group_by(trunc_col)
            .order_by(trunc_col)
        )
        result = await self._session.execute(stmt)
        return [
            {
                "date": row.period.strftime("%Y-%m-%d") if row.period else "",
                "revenue": row.revenue,
            }
            for row in result.all()
        ]

    async def orders_by_status(
        self,
        from_date: datetime | None = None,
        to_date: datetime | None = None,
    ) -> list[dict]:
        """Count orders grouped by status."""
        stmt = select(
            Order.status,
            func.count(Order.id).label("count"),
        )
        if from_date:
            stmt = stmt.where(Order.created_at >= from_date)
        if to_date:
            stmt = stmt.where(Order.created_at <= to_date)
        stmt = stmt.group_by(Order.status)
        result = await self._session.execute(stmt)
        return [
            {"status": row.status, "count": row.count}
            for row in result.all()
        ]

    async def top_products(
        self,
        from_date: datetime | None = None,
        to_date: datetime | None = None,
        limit: int = 10,
    ) -> list[dict]:
        """Top N products by quantity sold."""
        stmt = (
            select(
                OrderItem.product_id,
                func.sum(OrderItem.quantity).label("total_quantity"),
            )
            .join(Order, Order.id == OrderItem.order_id)
            .where(
                Order.status.in_(["delivered", "confirmed", "shipping"]),
            )
        )
        if from_date:
            stmt = stmt.where(Order.created_at >= from_date)
        if to_date:
            stmt = stmt.where(Order.created_at <= to_date)
        stmt = (
            stmt.group_by(OrderItem.product_id)
            .order_by(func.sum(OrderItem.quantity).desc())
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        rows = result.all()  # cursor is single-use — capture once, reuse below
        product_ids = [row.product_id for row in rows]

        # Fetch product names
        products = {}
        if product_ids:
            p_stmt = select(Product.id, Product.name).where(Product.id.in_(product_ids))
            p_result = await self._session.execute(p_stmt)
            products = {row.id: row.name for row in p_result.all()}

        return [
            {
                "product_id": row.product_id,
                "product_name": products.get(row.product_id, "Unknown"),
                "total_quantity": row.total_quantity,
            }
            for row in rows
        ]

    async def recent_orders(self, limit: int = 10) -> list[dict]:
        """Last N orders with basic info."""
        stmt = (
            select(Order)
            .order_by(Order.created_at.desc())
            .limit(limit)
        )
        result = await self._session.execute(stmt)
        return [
            {
                "id": o.id,
                "customer_name": o.customer_name,
                "total": o.total or 0,
                "status": o.status.value if hasattr(o.status, "value") else o.status,
                "created_at": str(o.created_at) if o.created_at else "",
            }
            for o in result.scalars().all()
        ]
