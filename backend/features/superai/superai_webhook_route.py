"""
Public webhook nhận cập nhật đơn từ SuperAI.
Prefix: /api/v1/superai
KHÔNG auth admin — SuperAI gọi trực tiếp. Bảo vệ bằng ?secret= (SUPERAI_WEBHOOK_SECRET).
SuperAI coi là thành công khi nhận HTTP 200.
"""
import logging

from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import JSONResponse

from config.config import settings
from container import superai_order_service
from features.superai.superai_order_schema import (
    SuperaiTrackItem,
    SuperaiTrackListResponse,
    SuperaiTrackOrder,
)
from features.superai.superai_order_service import SuperaiOrderService

router = APIRouter(prefix="/superai", tags=["SuperAI Webhook"])
logger = logging.getLogger(__name__)


@router.get("/track", response_model=SuperaiTrackListResponse)
async def track_superai_orders(
    phone: str = Query(..., min_length=6, max_length=20, description="SĐT người nhận"),
    svc: SuperaiOrderService = Depends(superai_order_service),
):
    """Công khai: tra cứu đơn SuperAI bằng SĐT — trạng thái + mã vận đơn ĐVVC + thu COD."""
    rows = await svc.track_by_phone(phone)
    orders = [
        SuperaiTrackOrder(
            superai_code=r.superai_code,
            shortcode=r.shortcode,
            carrier_code=r.carrier_code,
            carrier_name=r.carrier_name,
            status=r.status,
            status_name=r.status_name,
            amount=r.amount or 0,
            receiver_name=r.receiver_name,
            receiver_phone=r.receiver_phone,
            items=[SuperaiTrackItem(**it) for it in svc.extract_items(r.raw)],
            updated_at=r.sa_updated_at or (r.updated_at.isoformat() if r.updated_at else None),
        )
        for r in rows
    ]
    return SuperaiTrackListResponse(phone=phone, total=len(orders), orders=orders)


@router.get("/webhook")
async def superai_webhook_verify():
    """SuperAI ping GET để verify URL khi đăng ký webhook → trả 200."""
    return JSONResponse({"success": True}, status_code=status.HTTP_200_OK)


@router.post("/webhook")
async def superai_webhook(
    request: Request,
    secret: str | None = None,
    svc: SuperaiOrderService = Depends(superai_order_service),
):
    configured = (settings.superai_webhook_secret or "").strip()
    if configured and (secret or "").strip() != configured:
        return JSONResponse({"success": False, "message": "invalid secret"},
                            status_code=status.HTTP_401_UNAUTHORIZED)

    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"success": False, "message": "invalid json"},
                            status_code=status.HTTP_400_BAD_REQUEST)

    # SuperAI có thể gửi 1 object, hoặc list, hoặc {data: [...]}.
    if isinstance(body, dict) and isinstance(body.get("data"), list):
        events = body["data"]
    elif isinstance(body, list):
        events = body
    elif isinstance(body, dict):
        events = [body]
    else:
        events = []

    processed = 0
    for ev in events:
        if not isinstance(ev, dict):
            continue
        try:
            row = await svc.ingest_webhook(ev)
            if row is not None:
                processed += 1
        except Exception:  # nuốt lỗi từng event để vẫn trả 200 cho phần còn lại
            logger.exception("SuperAI webhook: lỗi xử lý event %s", ev.get("code"))

    return JSONResponse({"success": True, "processed": processed}, status_code=status.HTTP_200_OK)
