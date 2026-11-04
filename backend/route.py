"""
route.py — aggregates all feature routers under /api/v1 prefix.

Public storefront: /api/v1/categories, /api/v1/slides, /api/v1/products,
                   /api/v1/customers, /api/v1/me, /api/v1/orders
Admin panel:       /api/v1/admin/auth, /api/v1/admin/users,
                   /api/v1/admin/customers, /api/v1/admin/categories,
                   /api/v1/admin/units, /api/v1/admin/products,
                   /api/v1/admin/orders, /api/v1/admin/dashboard,
                   /api/v1/admin/inventory, /api/v1/admin/slides,
                   /api/v1/admin/settings
Legacy routes:     /api/users, /api/products, /api/categories,
                   /api/orders, /api/slides (kept for backward compat)
"""
from fastapi import APIRouter

# ── Admin routes ─────────────────────────────────────────────────────────────
from features.user.admin_auth_route import router as admin_auth_router
from features.user.admin_user_route import router as admin_user_router
from features.customer.customer_admin_route import router as admin_customer_router
from features.category.category_admin_route import router as admin_category_router
from features.category.category_media_admin_route import router as admin_category_media_router
from features.unit.unit_admin_route import router as admin_unit_router
from features.product.product_admin_route import router as admin_product_router
from features.product.product_media_admin_route import router as admin_product_media_router
from features.product.product_upload_admin_route import router as admin_upload_router
from features.product.product_upload_admin_route import direct_router as upload_direct_router
from features.product.product_media_route import router as product_media_router
from features.order.order_admin_route import router as admin_order_router
from features.dashboard.dashboard_route import router as dashboard_router
from features.inventory.inventory_admin_route import router as admin_inventory_router
from features.slide.slide_admin_route import router as admin_slide_router
from features.settings.settings_admin_route import router as admin_settings_router
from features.superai.superai_admin_route import router as admin_superai_router

# ── Public storefront routes ─────────────────────────────────────────────────
from features.category.category_route import router as category_router
from features.slide.slide_route import router as slide_router
from features.product.product_route import router as product_router
from features.settings.settings_route import router as settings_router
from features.customer.customer_route import router as customer_router
from features.customer.customer_auth_route import router as customer_auth_router
from features.customer.storefront_me_route import router as storefront_me_router
from features.order.order_route import router as order_router
from features.unit.unit_route import router as unit_router
from features.superai.superai_webhook_route import router as superai_webhook_router

# ── Legacy / backward-compat routes ──────────────────────────────────────────
from features.slide.slide_legacy_route import router as legacy_slide_router
from features.user.user_route import router as user_router

# ── V1 API ─────────────────────────────────────────────────────────────────
api_v1 = APIRouter(prefix="/api/v1")

api_v1.include_router(admin_auth_router)
api_v1.include_router(admin_user_router)
api_v1.include_router(admin_customer_router)
api_v1.include_router(admin_category_router)
api_v1.include_router(admin_category_media_router)
api_v1.include_router(admin_unit_router)
api_v1.include_router(admin_product_router)
api_v1.include_router(admin_product_media_router)
api_v1.include_router(admin_upload_router)
api_v1.include_router(upload_direct_router)
api_v1.include_router(admin_order_router)
api_v1.include_router(dashboard_router)
api_v1.include_router(admin_inventory_router)
api_v1.include_router(admin_slide_router)
api_v1.include_router(admin_settings_router)
api_v1.include_router(admin_superai_router)

api_v1.include_router(category_router)
api_v1.include_router(slide_router)
api_v1.include_router(product_router)
api_v1.include_router(product_media_router)
api_v1.include_router(settings_router)
api_v1.include_router(customer_router)
api_v1.include_router(customer_auth_router)
api_v1.include_router(storefront_me_router)
api_v1.include_router(order_router)
api_v1.include_router(unit_router)
api_v1.include_router(superai_webhook_router)

# ── Legacy prefix /api (backward compat) ────────────────────────────────────
legacy_api = APIRouter(prefix="/api")
legacy_api.include_router(legacy_slide_router)
legacy_api.include_router(user_router)

# ── Root router ──────────────────────────────────────────────────────────────
api_router = APIRouter()
api_router.include_router(api_v1)
api_router.include_router(legacy_api)
