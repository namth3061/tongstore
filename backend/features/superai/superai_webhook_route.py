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
    orders = []
    for r in rows:
        tracking = svc.extract_tracking(r.raw)
        eta = svc.estimate_delivery(r.raw, r.status_name)
        orders.append(
            SuperaiTrackOrder(
                superai_code=r.superai_code,
                shortcode=r.shortcode,
                carrier_code=r.carrier_code,
                carrier_name=r.carrier_name,
                status=r.status,
                status_name=r.status_name,
                carrier_status_name=tracking.get("carrier_status_name"),
                link_tracking=tracking.get("link_tracking"),
                est_delivery_from=eta.get("est_delivery_from"),
                est_delivery_to=eta.get("est_delivery_to"),
                amount=r.amount or 0,
                receiver_name=r.receiver_name,
                receiver_phone=r.receiver_phone,
                receiver_address=r.receiver_address,
                items=[SuperaiTrackItem(**it) for it in svc.extract_items(r.raw)],
                updated_at=r.sa_updated_at or (r.updated_at.isoformat() if r.updated_at else None),
            )
        )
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
    # Secret bảo vệ chống gọi giả mạo. LƯU Ý: SuperAI giao webhook tới đúng URL đã
    # đăng ký (kèm ?secret=), nhưng một số trường hợp KHÔNG giữ lại query string khi
    # POST → nếu chặn cứng "thiếu secret" sẽ mất sạch đơn. Nên:
    #   - có secret & KHỚP  → nhận.
    #   - có secret & SAI   → 401 (gọi giả mạo rõ ràng).
    #   - THIẾU secret      → vẫn nhận, chỉ cảnh báo (khả năng SuperAI bỏ query).
    configured = (settings.superai_webhook_secret or "").strip()
    provided = (secret or "").strip()
    if configured and provided and provided != configured:
        logger.warning("SuperAI webhook: secret sai → từ chối (từ %s)", request.client.host if request.client else "?")
        return JSONResponse({"success": False, "message": "invalid secret"},
                            status_code=status.HTTP_401_UNAUTHORIZED)
    if configured and not provided:
        logger.warning("SuperAI webhook: request THIẾU ?secret= (SuperAI có thể đã bỏ query) → vẫn xử lý")

    try:
        body = await request.json()
    except Exception:
        logger.warning("SuperAI webhook: body không phải JSON hợp lệ")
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

    logger.info(
        "SuperAI webhook: nhận %d event (type=%s, code đầu=%s)",
        len(events),
        (events[0].get("type") if events and isinstance(events[0], dict) else None),
        (events[0].get("code") if events and isinstance(events[0], dict) else None),
    )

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
