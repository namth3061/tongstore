"""
InventoryController — thin layer between router and service.
"""
from fastapi import HTTPException, status

from config.config import settings
from features.inventory.inventory_schema import (
    InventoryAdjustRequest,
    InventoryListItem,
    StockHistoryItem,
)
from features.inventory.inventory_service import InventoryService


class InventoryController:
    def __init__(self, service: InventoryService):
        self._svc = service

    async def list_inventory(
        self,
        low_stock: bool | None = None,
        category_id: str | None = None,
        search: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> dict:
        skip = (page - 1) * limit
        products, total = await self._svc.list_with_stock(
            low_stock=low_stock,
            category_id=category_id,
            search=search,
            skip=skip,
            limit=limit,
        )
        threshold = settings.low_stock_threshold
        return {
            "data": [
                {
                    "product_id": p.id,
                    "name": p.name,
                    "brand": p.brand,
                    "category_id": p.category_id,
                    "current_stock": p.stock_quantity,
                    "default_unit": p.default_unit,
                    "is_low_stock": p.stock_quantity <= threshold,
                }
                for p in products
            ],
            "total": total,
            "page": page,
            "limit": limit,
        }

    async def adjust_stock(
        self,
        product_id: str,
        admin_id: str,
        data: InventoryAdjustRequest,
    ) -> dict:
        """Apply a stock adjustment."""
        try:
            result = await self._svc.adjust_stock(
                product_id=product_id,
                adjustment_type=data.type,
                quantity=data.quantity,
                admin_id=admin_id,
                unit_id=data.unit_id,
                note=data.note,
            )
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if result is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy sản phẩm.")
        stock_before, stock_after = result
        return {
            "product_id": product_id,
            "type": data.type,
            "quantity": data.quantity,
            "unit_id": data.unit_id,
            "stock_before": stock_before,
            "stock_after": stock_after,
        }

    async def get_history(
        self,
        product_id: str,
        page: int = 1,
        limit: int = 50,
    ) -> dict:
        """Get stock adjustment history for a product."""
        skip = (page - 1) * limit
        adjustments = await self._svc.get_adjustment_history(product_id, skip, limit)
        return {
            "data": [
                StockHistoryItem(
                    id=a.id,
                    type=a.type,
                    quantity_delta=a.quantity_delta,
                    stock_before=a.stock_before,
                    stock_after=a.stock_after,
                    note=a.note,
                    adjusted_by=a.admin_id,
                    created_at=str(a.created_at) if a.created_at else "",
                ).model_dump()
                for a in adjustments
            ],
            "page": page,
            "limit": limit,
        }
