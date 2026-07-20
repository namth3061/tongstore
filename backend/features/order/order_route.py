"""
Order router — public (place order) and customer endpoints.
Prefix: /api/v1/orders
Place order: auth required.
"""
from fastapi import APIRouter, Depends, Query, HTTPException, status

from container import order_service, product_service
from core.auth import auth_required, CurrentCustomer
from config.enum.enum_product import OrderStatus
from features.order.order_schema import (
    OrderCreate,
    OrderResponse,
    OrderListResponse,
    OrderStatusUpdate,
    OrderTrackingListResponse,
)
from features.order.order_controller import OrderController
from features.order.order_service import OrderService
from features.product.product_service import ProductService
from core.telegram_notification import notify_order_created

router = APIRouter(prefix="/orders", tags=["Orders"])


def make_ctrl(order_svc: OrderService, product_svc: ProductService) -> OrderController:
    return OrderController(order_svc, product_svc)


@router.post("", response_model=OrderResponse, status_code=201)
async def create_order(
    data: OrderCreate,
    current: CurrentCustomer = Depends(auth_required),
    order_svc: OrderService = Depends(order_service),
    product_svc: ProductService = Depends(product_service),
):
    """Place a new order — authenticated customers only."""
    ctrl = make_ctrl(order_svc, product_svc)
    order = await ctrl.create_order(data, current.user_id)
    notify_order_created(order, created_by=f"Khách hàng: {current.user_id}")
    return order


@router.get("/track", response_model=OrderTrackingListResponse)
async def track_orders(
    phone: str = Query(..., min_length=6, max_length=20, description="SĐT khách để tra cứu đơn"),
    order_svc: OrderService = Depends(order_service),
    product_svc: ProductService = Depends(product_service),
):
    """
    Public: tra cứu đơn hàng bằng SĐT (không cần đăng nhập).
    Trả về mỗi đơn kèm 2 phần trạng thái:
      1) order_stage (hành trình quốc tế → VN, admin đặt)
      2) shipping (vận chuyển nội địa realtime từ SuperAI + mã vận đơn)
    """
    ctrl = make_ctrl(order_svc, product_svc)
    return await ctrl.track_by_phone(phone)


@router.get("/me", response_model=OrderListResponse)
async def get_my_orders(
    current: CurrentCustomer = Depends(auth_required),
    order_svc: OrderService = Depends(order_service),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    """List own orders — authenticated customers only."""
    ctrl = make_ctrl(order_svc, None)
    skip = (page - 1) * limit
    return await ctrl.list_user_orders(current.user_id, skip, limit)


@router.get("/me/{order_id}", response_model=OrderResponse)
async def get_my_order(
    order_id: str,
    current: CurrentCustomer = Depends(auth_required),
    order_svc: OrderService = Depends(order_service),
):
    """Get own order detail — authenticated customers only."""
    ctrl = make_ctrl(order_svc, None)
    return await ctrl.get_user_order(current.user_id, order_id)


@router.patch("/me/{order_id}/status", response_model=OrderResponse)
async def update_my_order_status(
    order_id: str,
    data: OrderStatusUpdate,
    current: CurrentCustomer = Depends(auth_required),
    order_svc: OrderService = Depends(order_service),
    product_svc: ProductService = Depends(product_service),
):
    """Update status for own order with transition validation."""
    allowed = {OrderStatus.CANCELLED}
    if data.status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Customers can only cancel their own orders",
        )
    # Pass product_svc so a customer cancellation restores stock, matching the admin path.
    ctrl = make_ctrl(order_svc, product_svc)
    return await ctrl.update_user_status(current.user_id, order_id, data.status)
