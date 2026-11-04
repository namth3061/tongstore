"""
Dependency container — FastAPI dependency factories.
Each factory receives the db session and returns a ready-to-use service.
"""
from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from config.db import get_db

from features.user.user_service import UserService
from features.user.user_repo import UserRepo
from features.product.product_service import ProductService
from features.product.product_repo import ProductRepo
from features.order.order_service import OrderService
from features.order.order_repo import OrderRepo
from features.category.category_service import CategoryService
from features.category.category_repo import CategoryRepo
from features.category.category_media_service import CategoryMediaService
from features.category.category_media_repo import CategoryMediaRepo
from features.customer.customer_service import CustomerService
from features.customer.customer_repo import CustomerRepo
from features.unit.unit_service import UnitService
from features.unit.unit_repo import UnitRepo
from features.slide.slide_service import SlideService
from features.slide.slide_repo import SlideRepo
from features.product.product_media_service import ProductMediaService
from features.product.product_media_repo import ProductMediaRepo
from features.settings.settings_service import SettingsService
from features.settings.settings_repo import SettingsRepo
from features.superai.superai_order_service import SuperaiOrderService
from features.superai.superai_order_repo import SuperaiOrderRepo


# ── Service factories (FastAPI dependencies) ───────────────────────────────────
# NOTE: each factory uses `Depends(get_db)` so FastAPI injects an AsyncSession.

async def user_service(db: AsyncSession = Depends(get_db)) -> UserService:
    return UserService(UserRepo(db))


async def product_service(db: AsyncSession = Depends(get_db)) -> ProductService:
    return ProductService(ProductRepo(db))


async def order_service(db: AsyncSession = Depends(get_db)) -> OrderService:
    return OrderService(OrderRepo(db))


async def order_service_with_product(db: AsyncSession = Depends(get_db)) -> tuple[OrderService, ProductService]:
    order_svc = OrderService(OrderRepo(db))
    product_svc = ProductService(ProductRepo(db))
    return order_svc, product_svc


async def category_service(db: AsyncSession = Depends(get_db)) -> CategoryService:
    return CategoryService(CategoryRepo(db))


async def category_media_service(db: AsyncSession = Depends(get_db)) -> CategoryMediaService:
    return CategoryMediaService(CategoryMediaRepo(db))


async def customer_service(db: AsyncSession = Depends(get_db)) -> CustomerService:
    return CustomerService(CustomerRepo(db))


async def unit_service(db: AsyncSession = Depends(get_db)) -> UnitService:
    return UnitService(UnitRepo(db))


async def slide_service(db: AsyncSession = Depends(get_db)) -> SlideService:
    return SlideService(SlideRepo(db))


async def product_media_service(db: AsyncSession = Depends(get_db)) -> ProductMediaService:
    return ProductMediaService(ProductMediaRepo(db))


async def settings_service(db: AsyncSession = Depends(get_db)) -> SettingsService:
    return SettingsService(SettingsRepo(db))


async def superai_order_service(db: AsyncSession = Depends(get_db)) -> SuperaiOrderService:
    return SuperaiOrderService(SuperaiOrderRepo(db))
