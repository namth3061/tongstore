"""
Feature models package — one file per domain model.

Canonical model definitions live in:
  features/user_model.py
  features/customer_model.py
  features/order_model.py
  features/product_model.py
  features/category_model.py
  features/unit_model.py
  features/stock_adjustment_model.py

This ``__init__.py`` re-exports everything so that existing callers
``from features.models import X`` keep working without any changes.
"""
from features.category_model import Category
from features.category.category_media_model import CategoryMedia
from features.customer_model import Customer
from features.order_model import Order, OrderItem
from features.product_model import Product
from features.product.product_media_model import ProductMedia
from features.slide_model import Slide
from features.unit_model import Unit, ProductUnit
from features.user_model import User
from features.stock_adjustment_model import StockAdjustment
from features.settings.settings_model import Settings
from features.superai_order_model import SuperaiOrder

__all__ = [
    "Category",
    "CategoryMedia",
    "Customer",
    "Order",
    "OrderItem",
    "Product",
    "ProductMedia",
    "ProductUnit",
    "Settings",
    "Slide",
    "StockAdjustment",
    "SuperaiOrder",
    "Unit",
    "User",
]
