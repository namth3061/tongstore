"""
Dashboard router — analytics endpoints for the admin panel.
Prefix: /api/v1/admin/dashboard
Access: ADMIN or USER (via admin_auth_required)
"""
from fastapi import APIRouter, Depends, Query

from config.db import get_db
from features.dashboard.dashboard_repo import DashboardRepo
from features.dashboard.dashboard_service import DashboardService
from features.dashboard.dashboard_schema import (
    DashboardSummaryResponse,
    RevenueSeriesResponse,
    RevenueDataPoint,
    OrdersByStatusResponse,
)
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/dashboard", tags=["Admin Dashboard"])


async def dashboard_svc(db=Depends(get_db)) -> DashboardService:
    """Dependency factory for DashboardService."""
    return DashboardService(DashboardRepo(db))


@router.get("/summary", response_model=DashboardSummaryResponse)
async def dashboard_summary(
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: DashboardService = Depends(dashboard_svc),
):
    """Summary cards: orders today, revenue today, total customers, low-stock count."""
    return await svc.summary()


@router.get("/revenue", response_model=RevenueSeriesResponse)
async def dashboard_revenue(
    from_date: str | None = Query(None),
    to_date: str | None = Query(None),
    from_qs: str | None = Query(None, alias="from"),
    to_qs: str | None = Query(None, alias="to"),
    group_by: str = Query("day"),
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: DashboardService = Depends(dashboard_svc),
):
    """Revenue series over time — query: ?from=, ?to=, ?group_by=day|week|month."""
    start = from_date or from_qs
    end = to_date or to_qs
    data = await svc.revenue_series(start, end, group_by)
    return RevenueSeriesResponse(
        data=[RevenueDataPoint(**d) for d in data]
    )


@router.get("/orders-by-status", response_model=OrdersByStatusResponse)
async def dashboard_orders_by_status(
    from_date: str | None = Query(None),
    to_date: str | None = Query(None),
    from_qs: str | None = Query(None, alias="from"),
    to_qs: str | None = Query(None, alias="to"),
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: DashboardService = Depends(dashboard_svc),
):
    """Order counts grouped by status — query: ?from=, ?to=."""
    start = from_date or from_qs
    end = to_date or to_qs
    data = await svc.orders_by_status(start, end)
    return OrdersByStatusResponse(data=data)


@router.get("/top-products")
async def dashboard_top_products(
    from_date: str | None = Query(None),
    to_date: str | None = Query(None),
    from_qs: str | None = Query(None, alias="from"),
    to_qs: str | None = Query(None, alias="to"),
    limit: int = Query(10, ge=1, le=50),
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: DashboardService = Depends(dashboard_svc),
):
    """Top N products by quantity sold — query: ?from=, ?to=, ?limit=10."""
    start = from_date or from_qs
    end = to_date or to_qs
    data = await svc.top_products(start, end, limit)
    return {"data": data}


@router.get("/recent-orders")
async def dashboard_recent_orders(
    limit: int = Query(10, ge=1, le=50),
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: DashboardService = Depends(dashboard_svc),
):
    """Last N orders — query: ?limit=10."""
    data = await svc.recent_orders(limit)
    return {"data": data}
