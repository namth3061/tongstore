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

    @staticmethod
    def _parse_dt(value: str | None) -> datetime | None:
        """Parse an ISO date/datetime as timezone-aware UTC.

        A bare date ("2024-01-01") parses to a naive datetime; mixing it with the
        tz-aware `datetime.now(timezone.utc)` fallback (or a timestamptz column)
        raises "can't compare offset-naive and offset-aware datetimes".
        """
        if not value:
            return None
        dt = datetime.fromisoformat(value)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt

    async def revenue_series(
        self,
        from_date: str | None = None,
        to_date: str | None = None,
        group_by: str = "day",
    ) -> list[dict]:
        start = self._parse_dt(from_date) or (datetime.now(timezone.utc) - timedelta(days=30))
        end = self._parse_dt(to_date) or datetime.now(timezone.utc)
        return await self._repo.revenue_series(start, end, group_by)

    async def orders_by_status(
        self,
        from_date: str | None = None,
        to_date: str | None = None,
    ) -> list[dict]:
        return await self._repo.orders_by_status(self._parse_dt(from_date), self._parse_dt(to_date))

    async def top_products(
        self,
        from_date: str | None = None,
        to_date: str | None = None,
        limit: int = 10,
    ) -> list[dict]:
        return await self._repo.top_products(self._parse_dt(from_date), self._parse_dt(to_date), limit)

    async def recent_orders(self, limit: int = 10) -> list[dict]:
        return await self._repo.recent_orders(limit)
