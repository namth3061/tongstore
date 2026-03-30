"""
Route utilities — DRY helpers for controllers.

Provides `get_controller` so route handlers don't need to repeat
`ctrl = XxxController(svc)` on every endpoint.
"""
from typing import Callable, TypeVar

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from config.db import get_db
from features.customer.customer_service import CustomerService
from features.customer.customer_repo import CustomerRepo
from features.product.product_service import ProductService
from features.product.product_repo import ProductRepo
from features.order.order_service import OrderService
from features.order.order_repo import OrderRepo
from features.category.category_service import CategoryService
from features.category.category_repo import CategoryRepo
from features.unit.unit_service import UnitService
from features.unit.unit_repo import UnitRepo


# ── Service factories (FastAPI dependencies) ───────────────────────────────────

async def customer_svc(db: AsyncSession = Depends(get_db)) -> CustomerService:
    return CustomerService(CustomerRepo(db))


async def product_svc(db: AsyncSession = Depends(get_db)) -> ProductService:
    return ProductService(ProductRepo(db))


async def order_svc(db: AsyncSession = Depends(get_db)) -> OrderService:
    return OrderService(OrderRepo(db))


async def category_svc(db: AsyncSession = Depends(get_db)) -> CategoryService:
    return CategoryService(CategoryRepo(db))


async def unit_svc(db: AsyncSession = Depends(get_db)) -> UnitService:
    return UnitService(UnitRepo(db))


# ── Controller factory ─────────────────────────────────────────────────────────
C = TypeVar("C")


def get_controller(ctrl_cls: type[C], svc_dep: Callable) -> Callable:
    """
    Return a FastAPI dependency that builds a controller from its resolved service.

    Usage:
        ctrl: XxxController = Depends(get_controller(XxxController, xxx_svc))

    FastAPI resolves `svc_dep` first (injecting the DB session), then
    constructs the controller — one fresh instance per request.

    Named exports (matching container.py) are provided at the bottom of this file.
    """

    async def factory(svc=Depends(svc_dep)):  # type: ignore[arg-type]
        return ctrl_cls(svc)

    return factory


# ── Named exports ──────────────────────────────────────────────────────────────
customer_service = customer_svc
product_service = product_svc
order_service = order_svc
category_service = category_svc
unit_service = unit_svc
