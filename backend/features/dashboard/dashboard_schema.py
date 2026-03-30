"""
Dashboard Pydantic schemas.
"""
from datetime import datetime

from pydantic import BaseModel
from typing import Optional


class DashboardSummaryResponse(BaseModel):
    orders_today: int
    revenue_today: int
    total_customers: int
    low_stock_count: int


class RevenueDataPoint(BaseModel):
    date: str
    revenue: int


class RevenueSeriesResponse(BaseModel):
    data: list[RevenueDataPoint]


class OrdersByStatusItem(BaseModel):
    status: str
    count: int


class OrdersByStatusResponse(BaseModel):
    data: list[OrdersByStatusItem]


class TopProductItem(BaseModel):
    product_id: str
    product_name: str
    total_quantity: int


class TopProductsResponse(BaseModel):
    data: list[TopProductItem]


class RecentOrderItem(BaseModel):
    id: str
    customer_name: str | None
    total: int
    status: str
    created_at: datetime


class RecentOrdersResponse(BaseModel):
    data: list[RecentOrderItem]
