"""
Crawl đơn từ cổng SuperAI (api.mysupership.vn) về bảng `superai_orders`.

Vì Platform API (api.superai.vn) KHÔNG có endpoint list đơn, ta dùng API nội bộ
của cổng khách hàng để kéo toàn bộ đơn theo khoảng ngày, rồi upsert qua
`SuperaiOrderService.ingest_webhook` — tái dùng đúng logic webhook: upsert theo
`code`, và liên kết + đồng bộ ngược đơn nội bộ khi `soc` trùng `orders.id`.

Chạy (từ thư mục backend):
    python -m scripts.crawl_superai_orders                       # 30 ngày gần nhất
    python -m scripts.crawl_superai_orders --begin 2026-01-01 --end 2026-07-25
    python -m scripts.crawl_superai_orders --max-pages 2         # debug, chỉ 2 trang

Credential cổng SuperAI được HARDCODE ngay dưới đây (AUTH) — không đọc từ .env.
Token/secret/identifier lấy từ DevTools khi đăng nhập khachhang.superai.vn.
Token có hạn dùng → khi crawl báo 401 thì cập nhật lại giá trị trong AUTH này.
"""
from __future__ import annotations

import argparse
import asyncio
import logging
from datetime import date, timedelta

import httpx

from config.db import async_session
from features.superai.mysupership_client import MySupershipAuth, MySupershipError, search_orders
from features.superai.superai_order_repo import SuperaiOrderRepo
from features.superai.superai_order_service import SuperaiOrderService

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("crawl_superai")

# ─── Credential cổng SuperAI (hardcode, không dùng env) ────────────────────────
# Lấy lại từ DevTools (header authorization bỏ "Bearer ", x-secret, x-identifier)
# khi token hết hạn (crawl trả HTTP 401).
AUTH = MySupershipAuth(
    base_url="https://api.mysupership.vn",
    token=(
        "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsImp0aSI6ImZhY2VlNzQxMDg2ZDY1ZDU0Y2E2ZDI0OTg5Yjk4MDBj"
        "ODc0ZGIyMGNhZmQ4ZDEyYjY3ZmUwNjgwZTAyYWYyZTQ4ZDdiNzE1OGVjZmNlZmFmIn0.eyJhdWQiOiIyIiwianRp"
        "IjoiZmFjZWU3NDEwODZkNjVkNTRjYTZkMjQ5ODliOTgwMGM4NzRkYjIwY2FmZDhkMTJiNjdmZTA2ODBlMDJhZjJl"
        "NDhkN2I3MTU4ZWNmY2VmYWYiLCJpYXQiOjE3NzU4OTc3MTAsIm5iZiI6MTc3NTg5NzcxMCwiZXhwIjoxODA3NDMz"
        "NzEwLCJzdWIiOiIyMDAzMjMiLCJzY29wZXMiOltdfQ.tVPbx7rp1vzcxD08Vtc8B3Qe43bd89jipOzPu7b-Y8qC_"
        "3Gc8W5oEGQT9OmITL06VypxTLmKTKgJJpb6Ijn4LBZgsC0h9hnVhzAstHMU-FNFOb_iUikJWXE65CivN3Vc-WBu4"
        "BRJ6toiilIGTWFRJBW3gQZOLh5yiRcyYNtHpQymfWpLSbrRINZVRc55hTm9Lq4Xp9uJ6dXeTu4QD4RjLjjhxk9KU"
        "B6rvEZFl7-VYoUeu2JyYjTBFpk6_jCIfwlTIcLUjTHRrFFMmAXbXVrG2iWD8sxxlE_qBr6YpD0D6NX-1FvPUxlKX"
        "a8xOQkiLuP0IG22iqznr9vyfHtwdG-OTDiKNkjsTvVeceqRHtIbYXkMMN7taEbQ2G2UxBR5NxhFPZOoOpQNsqXiI"
        "oIjiM7OJp5TePuqLuR6xZ7ndBd2uOFTwWlb7CfCALusYdPsWGL7CBEaqePltKGCJStQqNPMxcFl6rfYtRgMLNVk5"
        "HBkLMuttZJS21mWVeK4z9j3X8yht-vzbgpwKTTFefUke-IcnNFaE2ydzA4Z-_kxzpjhmqK-khgGV3roigTzw6Oer"
        "Eq3VipiJuoLds3l3BjgPOBOZpSlXYj_Ivv9PErxrb9JY7Y50pudMyghkmt1YvgMp7iviUOP66fIbeqqcoeqUOsIp"
        "bwgJIwjUW8gN2xUKZim2u0"
    ),
    secret="3FFZb6iqZZRfv0f1vUkPMJoRBnE2WzNCBKQNE9Qq",
    identifier="237c5294964be9191f589f5d556cd018",
    build="1",
    platform="web",
    version="1.0.33",
)


def _to_payload(o: dict) -> dict:
    """
    Đơn từ cổng (api.mysupership.vn) → payload dạng webhook để `ingest_webhook`
    xử lý. Giữ nguyên toàn bộ trường gốc trong payload (→ lưu vào cột `raw`),
    chỉ bổ sung vài alias cho khớp tên trường webhook:
      - COD ở cổng là `collection` (webhook dùng `amount`)
      - địa chỉ đầy đủ ưu tiên `full_address`
      - `updated_at` fallback từ picked_at/created_at để hiển thị & sort
    """
    payload = dict(o)
    if not payload.get("amount"):
        payload["amount"] = o.get("collection")
    if o.get("full_address"):
        payload["address"] = o["full_address"]
    if not payload.get("updated_at"):
        payload["updated_at"] = o.get("updated_at") or o.get("picked_at") or o.get("created_at")
    return payload


async def crawl(begin: str, end: str, max_pages: int | None = None, session_factory=None) -> tuple[int, int, int]:
    """Quét mọi trang trong khoảng ngày, upsert từng đơn. Trả (đã_quét, đã_upsert, đã_xoá).

    session_factory: sessionmaker async tuỳ chọn — cho phép Celery task truyền
    engine/loop riêng mỗi lần chạy (tránh lỗi 'Future attached to a different loop').
    Mặc định dùng `async_session` của app.

    Đối soát xoá: sau khi crawl TRỌN cửa sổ (không giới hạn --max-pages), đơn nào
    trong DB (tạo trong cửa sổ) mà SuperAI không còn trả về → hard-delete.
    """
    factory = session_factory or async_session
    seen = 0
    upserted = 0
    deleted = 0
    present_codes: set[str] = set()
    async with httpx.AsyncClient(timeout=60.0) as http:
        async with factory() as db:
            svc = SuperaiOrderService(SuperaiOrderRepo(db))
            page = 1
            last_page = 1
            while True:
                orders = await search_orders(http, AUTH, page=page, begin=begin, end=end)
                rows = orders.get("data") or []
                last_page = int(orders.get("last_page") or 1)
                if page == 1:
                    total = int(orders.get("total") or 0)
                    logger.info("Tổng %s đơn · %s trang · khoảng %s → %s", total, last_page, begin, end)
                if not rows:
                    break
                for o in rows:
                    if not isinstance(o, dict):
                        continue
                    seen += 1
                    code = o.get("code")
                    if code:
                        present_codes.add(str(code))
                    try:
                        row = await svc.ingest_webhook(_to_payload(o))
                        if row is not None:
                            upserted += 1
                    except Exception:
                        logger.exception("Lỗi upsert đơn code=%s", o.get("code"))
                await db.commit()
                logger.info("Trang %s/%s: %s đơn (upsert luỹ kế %s)", page, last_page, len(rows), upserted)
                if page >= last_page or (max_pages and page >= max_pages):
                    break
                page += 1

            # Đối soát xoá — chỉ khi crawl trọn cửa sổ (không --max-pages) & có dữ liệu.
            if max_pages is None and present_codes:
                deleted = await svc.reconcile_deleted(begin, end, present_codes)
                if deleted:
                    await db.commit()
                    logger.info("Đối soát: xoá %s đơn không còn trên SuperAI (cửa sổ %s → %s)", deleted, begin, end)
    return seen, upserted, deleted


def _default_range() -> tuple[str, str]:
    today = date.today()
    return (today - timedelta(days=30)).isoformat(), today.isoformat()


def main() -> None:
    def_begin, def_end = _default_range()
    ap = argparse.ArgumentParser(description="Crawl đơn SuperAI (cổng) về superai_orders.")
    ap.add_argument("--begin", default=def_begin, help="YYYY-MM-DD (mặc định 30 ngày trước)")
    ap.add_argument("--end", default=def_end, help="YYYY-MM-DD (mặc định hôm nay)")
    ap.add_argument("--max-pages", type=int, default=None, help="Giới hạn số trang (debug)")
    args = ap.parse_args()

    try:
        seen, upserted, deleted = asyncio.run(crawl(args.begin, args.end, args.max_pages))
    except MySupershipError as exc:
        logger.error("Cổng SuperAI lỗi: %s", exc)
        raise SystemExit(1)
    logger.info("XONG. Quét %s đơn · upsert %s · xoá %s.", seen, upserted, deleted)


if __name__ == "__main__":
    main()
