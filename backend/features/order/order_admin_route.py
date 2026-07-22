"""
Admin Order router — list, detail, create, update, delete.
Prefix: /api/v1/admin/orders
Access: ADMIN or USER (via admin_auth_required)
"""
from fastapi import APIRouter, Depends, Query, status

from container import order_service, product_service
from features.order.order_schema import (
    OrderResponse,
    OrderListResponse,
    OrderStatusUpdate,
    OrderStageUpdate,
    OrderShippingUpdate,
    OrderEditUpdate,
    AdminOrderCreate,
)
from features.order.order_controller import OrderController
from features.order.order_service import OrderService
from features.product.product_service import ProductService
from core.auth_admin import admin_auth_required, CurrentAdmin
from core.telegram_notification import notify_order_created

router = APIRouter(prefix="/admin/orders", tags=["Admin Orders"])


def make_ctrl(svc: OrderService, product_svc: ProductService | None = None) -> OrderController:
    """Build a fresh controller per-request."""
    return OrderController(svc, product_svc=product_svc)


# ── Create ──────────────────────────────────────────────────────────────────────

@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def admin_create_order(
    data: AdminOrderCreate,
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
    product_svc: ProductService = Depends(product_service),
):
    """Create a new order (admin/manual order entry)."""
    ctrl = make_ctrl(svc, product_svc)
    order = await ctrl.admin_create_order(data)
    notify_order_created(order, created_by=f"Admin: {_.full_name} ({_.email})")
    return order


# ── Read ───────────────────────────────────────────────────────────────────────

@router.get("", response_model=OrderListResponse)
async def admin_list_orders(
    status_filter: str | None = Query(None, alias="status"),
    customer_id: str | None = Query(None),
    from_date: str | None = Query(None),
    to_date: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
):
    """List all orders with filters — ADMIN or USER."""
    skip = (page - 1) * limit
    ctrl = make_ctrl(svc)
    return await ctrl.admin_list_orders(
        skip=skip,
        limit=limit,
        status_filter=status_filter,
        customer_id=customer_id,
        from_date=from_date,
        to_date=to_date,
        search=search,
    )


@router.get("/{order_id}", response_model=OrderResponse)
async def admin_get_order(
    order_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
):
    """Get full order detail with items + customer."""
    return await make_ctrl(svc).admin_get_order(order_id)


# ── Update ─────────────────────────────────────────────────────────────────────

@router.put("/{order_id}", response_model=OrderResponse)
async def admin_edit_order(
    order_id: str,
    data: OrderEditUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
    product_svc: ProductService = Depends(product_service),
):
    """
    Edit shipping info and/or items on an order.
    Blocked for SHIPPING and DELIVERED orders.
    Editing items recomputes subtotal / tax / total and adjusts stock.
    """
    ctrl = make_ctrl(svc, product_svc)
    return await ctrl.admin_edit_order(order_id, data)


@router.patch("/{order_id}/status", response_model=OrderResponse)
async def admin_update_order_status(
    order_id: str,
    data: OrderStatusUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
    product_svc: ProductService = Depends(product_service),
):
    """
    Update order status with transition validation.
    Validates: PENDING→CONFIRMED/CANCELLED, CONFIRMED→SHIPPING/CANCELLED,
    SHIPPING→DELIVERED/CANCELLED.
    Cancelling restores stock (requires product_svc, else the restore is skipped).
    """
    return await make_ctrl(svc, product_svc).admin_update_status(order_id, data.status)


@router.patch("/{order_id}/stage", response_model=OrderResponse)
async def admin_update_order_stage(
    order_id: str,
    data: OrderStageUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
):
    """Set the phần-1 international-journey stage (Đang về VN / Đã về VN / Đã ký kho VN …) + note."""
    return await make_ctrl(svc).admin_update_stage(order_id, data)


@router.post("/{order_id}/sync-superai", response_model=OrderResponse)
async def admin_sync_superai(
    order_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
):
    """
    Đồng bộ thông tin vận đơn từ SuperAI về đơn hàng (mã vận đơn ĐVVC, nhà vận chuyển,
    mã ngắn, mã SuperAI). Trả về đơn đã cập nhật; 502 nếu SuperAI lỗi.
    """
    return await make_ctrl(svc).admin_sync_superai(order_id)


@router.patch("/{order_id}/shipping", response_model=OrderResponse)
async def admin_update_shipping(
    order_id: str,
    data: OrderShippingUpdate,
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
):
    """
    Update shipping info (name, phone, address) on an order.
    Not allowed on DELIVERED orders.
    """
    return await make_ctrl(svc).admin_update_shipping(order_id, data)


# ── Delete ─────────────────────────────────────────────────────────────────────

@router.delete("/{order_id}")
async def admin_delete_order(
    order_id: str,
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: OrderService = Depends(order_service),
    product_svc: ProductService = Depends(product_service),
):
    """
    Soft-delete an order.
    Blocked for SHIPPING and DELIVERED orders.
    Restores stock for the order's units (requires product_svc).
    """
    try:
        await make_ctrl(svc, product_svc).admin_delete_order(order_id)
    except ValueError as exc:
        from fastapi import HTTPException
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return {"message": "Order deleted successfully"}
