"""
DashboardService — analytics for the admin dashboard.
"""
from datetime import datetime, timedelta, timezone

from config.config import settings
from features.dashboard.dashboard_repo import DashboardRepo


class DashboardService:
    def __init__(self, repo: DashboardRepo):
        self._repo = repo

    async def summary(self) -> dict:
        return {
            "orders_today": await self._repo.orders_today(),
            "revenue_today": await self._repo.revenue_today(),
            "total_customers": await self._repo.total_customers(),
            "low_stock_count": await self._repo.low_stock_count(settings.low_stock_threshold),
        }

    async def revenue_series(
        self,
        from_date: str | None = None,
        to_date: str | None = None,
        group_by: str = "day",
    ) -> list[dict]:
        if from_date:
            start = datetime.fromisoformat(from_date)
        else:
            start = datetime.now(timezone.utc) - timedelta(days=30)
        if to_date:
            end = datetime.fromisoformat(to_date)
        else:
            end = datetime.now(timezone.utc)
        return await self._repo.revenue_series(start, end, group_by)

    async def orders_by_status(
        self,
        from_date: str | None = None,
        to_date: str | None = None,
    ) -> list[dict]:
        start = datetime.fromisoformat(from_date) if from_date else None
        end = datetime.fromisoformat(to_date) if to_date else None
        return await self._repo.orders_by_status(start, end)

    async def top_products(
        self,
        from_date: str | None = None,
        to_date: str | None = None,
        limit: int = 10,
    ) -> list[dict]:
        start = datetime.fromisoformat(from_date) if from_date else None
        end = datetime.fromisoformat(to_date) if to_date else None
        return await self._repo.top_products(start, end, limit)

    async def recent_orders(self, limit: int = 10) -> list[dict]:
        return await self._repo.recent_orders(limit)
