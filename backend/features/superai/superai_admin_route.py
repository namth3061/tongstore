"""
Admin proxy for SuperAI (token stays on server).
Prefix: /api/v1/admin/shipping/superai
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status

from container import superai_order_service
from core.auth_admin import CurrentAdmin, admin_auth_required
from features.superai.superai_client import (
    SuperAIError,
    build_webhook_callback_url,
    get_webhook_info,
    list_carriers,
    register_webhook,
)
from features.superai.superai_order_schema import SuperaiOrderListResponse, SuperaiOrderResponse
from features.superai.superai_order_service import SuperaiOrderService

router = APIRouter(prefix="/admin/shipping/superai", tags=["Admin SuperAI"])


@router.get("/carriers")
async def admin_superai_carriers(_: CurrentAdmin = Depends(admin_auth_required)):
    """Danh sách nhà vận chuyển từ SuperAI (id, name, code)."""
    try:
        rows = await list_carriers()
    except SuperAIError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    return {"carriers": rows}


# ── Webhook ──────────────────────────────────────────────────────────────────

@router.get("/webhook")
async def admin_superai_webhook_info(_: CurrentAdmin = Depends(admin_auth_required)):
    """Xem cấu hình webhook hiện tại + callback URL mà hệ thống này dùng."""
    callback_url = build_webhook_callback_url()
    try:
        info = await get_webhook_info()
    except SuperAIError as exc:
        # Vẫn trả callback_url để admin biết cần đăng ký gì, kèm cảnh báo.
        return {"callback_url": callback_url, "remote": None, "error": str(exc)}
    return {"callback_url": callback_url, "remote": info, "error": None}


@router.post("/webhook/register")
async def admin_superai_webhook_register(_: CurrentAdmin = Depends(admin_auth_required)):
    """Đăng ký callback URL của hệ thống này với SuperAI (áp dụng cho đơn mới)."""
    callback_url = build_webhook_callback_url()
    try:
        result = await register_webhook(callback_url)
    except SuperAIError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    return {"callback_url": callback_url, "result": result}


# ── Đơn nhận về từ SuperAI (đã lưu DB qua webhook) ────────────────────────────

@router.get("/orders", response_model=SuperaiOrderListResponse)
async def admin_superai_orders(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status_filter: str | None = Query(None, alias="status"),
    search: str | None = Query(None),
    _: CurrentAdmin = Depends(admin_auth_required),
    svc: SuperaiOrderService = Depends(superai_order_service),
):
    """Danh sách đơn SuperAI đã đồng bộ về DB (mới nhất trước)."""
    skip = (page - 1) * limit
    rows, total = await svc.list_orders(skip=skip, limit=limit, status=status_filter, search=search)
    return SuperaiOrderListResponse(
        data=[SuperaiOrderResponse.model_validate(r) for r in rows],
        total=total,
        page=page,
        limit=limit,
    )
