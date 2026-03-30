"""
Inventory Pydantic schemas.
"""
from datetime import datetime

from pydantic import BaseModel, Field


class InventoryListItem(BaseModel):
    product_id: str
    name: str
    brand: str
    category_id: str | None = None
    current_stock: int
    default_unit: str
    is_low_stock: bool

    class Config:
        from_attributes = True


class InventoryAdjustRequest(BaseModel):
    type: str = Field(..., pattern="^(IMPORT|EXPORT|CORRECTION)$")
    quantity: int = Field(..., ge=1)
    unit_id: str | None = Field(None, min_length=1, max_length=36)
    note: str | None = Field(None, max_length=500)


class StockHistoryItem(BaseModel):
    id: str
    type: str
    quantity_delta: int
    stock_before: int
    stock_after: int
    note: str | None
    adjusted_by: str
    created_at: datetime

    class Config:
        from_attributes = True
