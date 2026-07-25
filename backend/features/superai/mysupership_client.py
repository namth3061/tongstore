"""
Client cho API NỘI BỘ của cổng khách hàng SuperAI (khachhang.superai.vn →
api.mysupership.vn).

Khác với Platform API (api.superai.vn, token-based, KHÔNG list được đơn), API này
là API cổng dùng cho web app khách hàng — CÓ endpoint search/list đơn kèm phân
trang (Laravel paginator). Ta dùng nó để crawl toàn bộ đơn về `superai_orders`.

Xác thực: Bearer token + x-secret + x-identifier lấy từ phiên đăng nhập cổng.
Các giá trị này có hạn dùng → khi crawl lỗi 401 cần cập nhật lại trong .env.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import httpx


class MySupershipError(Exception):
    """API cổng trả error:true, HTTP lỗi, hoặc phản hồi không hợp lệ."""

    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.status_code = status_code


@dataclass(frozen=True)
class MySupershipAuth:
    """Credential lấy từ phiên đăng nhập cổng (script truyền vào, không đọc env)."""

    base_url: str
    token: str            # Bearer JWT (header authorization)
    secret: str = ""      # header x-secret
    identifier: str = ""  # header x-identifier
    build: str = "1"      # header x-build
    platform: str = "web"  # header x-platform
    version: str = "1.0.33"  # header x-version


def _headers(auth: MySupershipAuth) -> dict[str, str]:
    if not (auth.token or "").strip():
        raise MySupershipError("Thiếu Bearer token cổng SuperAI.")
    h: dict[str, str] = {
        "accept": "application/json",
        "content-type": "application/json",
        "authorization": f"Bearer {auth.token.strip()}",
        "x-build": str(auth.build or "1"),
        "x-platform": auth.platform or "web",
        "x-version": auth.version or "1.0.33",
        "ngrok-skip-browser-warning": "true",
        # Giả lập request từ cổng để tránh chặn theo origin/referer/UA.
        "origin": "https://khachhang.superai.vn",
        "referer": "https://khachhang.superai.vn/",
        "user-agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"
        ),
    }
    if (auth.secret or "").strip():
        h["x-secret"] = auth.secret.strip()
    if (auth.identifier or "").strip():
        h["x-identifier"] = auth.identifier.strip()
    return h


def build_search_body(begin: str, end: str) -> dict[str, Any]:
    """Body cho POST /v1/ai/orders/search — chỉ lọc theo khoảng ngày, còn lại để trống."""
    return {
        "code": "",
        "mcode": "",
        "soc": "",
        "address": "",
        "acode": "",
        "orderby": "desc",
        "phone": "",
        "carrier_code": "",
        "orders_error": "",
        "status": [],
        "pickup": [],
        "carrier": [],
        "print": [],
        "payer": [],
        "begin": begin,
        "end": end,
    }


async def search_orders(
    client: httpx.AsyncClient, auth: MySupershipAuth, *, page: int, begin: str, end: str
) -> dict[str, Any]:
    """
    POST /v1/ai/orders/search?page=N → trả về paginator `orders`:
    { current_page, last_page, per_page, total, data: [ {order}, ... ] }.
    Raise MySupershipError khi lỗi.
    """
    base = (auth.base_url or "https://api.mysupership.vn").rstrip("/")
    url = f"{base}/v1/ai/orders/search?page={int(page)}"
    r = await client.post(url, headers=_headers(auth), json=build_search_body(begin, end))
    if r.status_code >= 400:
        raise MySupershipError(f"HTTP {r.status_code}: {r.text[:300]}", r.status_code)
    data = r.json()
    if not isinstance(data, dict):
        raise MySupershipError("Phản hồi cổng SuperAI không hợp lệ.")
    if data.get("error"):
        raise MySupershipError(str(data.get("message") or "Cổng SuperAI từ chối yêu cầu."))
    orders = ((data.get("data") or {}).get("orders")) or {}
    if not isinstance(orders, dict):
        raise MySupershipError("Không tìm thấy danh sách đơn trong phản hồi.")
    return orders
