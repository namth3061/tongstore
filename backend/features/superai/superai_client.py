"""
HTTP client for SuperAI Platform API (shipping).
Docs: https://docs.superai.vn/guide/
"""
from __future__ import annotations

from typing import Any

import httpx

from config.config import settings


class SuperAIError(Exception):
    """SuperAI returned error: true or non-JSON / HTTP error."""

    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.status_code = status_code


def _base_url() -> str:
    return (settings.superai_api_base or "https://api.superai.vn").rstrip("/")


def _headers(json_body: bool = True, token: str | None = None) -> dict[str, str]:
    h = {"Accept": "application/json"}
    if json_body:
        h["Content-Type"] = "application/json"
    tok = (token if token is not None else settings.superai_token or "").strip()
    if tok:
        h["Token"] = tok
    return h


def _webhook_token() -> str:
    """Access-Token dùng cho endpoint webhook.

    Ưu tiên SUPERAI_WEBHOOK_API_KEY (token có scope webhook); nếu trống thì
    fallback về SUPERAI_TOKEN.
    """
    return (settings.superai_webhook_api_key or settings.superai_token or "").strip()


def _parse_envelope(data: Any) -> dict[str, Any]:
    if not isinstance(data, dict):
        raise SuperAIError("Phản hồi SuperAI không hợp lệ.")
    if data.get("error"):
        msg = data.get("message") or "SuperAI từ chối yêu cầu."
        raise SuperAIError(str(msg))
    return data


async def list_carriers() -> list[dict[str, Any]]:
    """GET /v1/platform/carriers/list → [{ id, name, code }, ...]"""
    url = f"{_base_url()}/v1/platform/carriers/list"
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.get(url, headers=_headers(json_body=False))
    if r.status_code >= 400:
        raise SuperAIError(f"HTTP {r.status_code} khi lấy danh sách nhà vận chuyển.", r.status_code)
    data = r.json()
    env = _parse_envelope(data)
    raw = env.get("data")
    if not isinstance(raw, list):
        raise SuperAIError("Định dạng danh sách nhà vận chuyển không đúng.")
    return raw


def build_create_order_payload(
    *,
    order_id: str,
    customer_name: str,
    customer_phone: str,
    customer_address: str,
    receiver_province: str,
    receiver_district: str,
    receiver_commune: str,
    amount: int,
    value: int,
    weight_grams: int,
    carrier_code: str,
    product_lines: list[dict[str, Any]],
) -> dict[str, Any]:
    """Body for POST /v1/platform/orders/create."""
    pickup_code = (settings.superai_pickup_code or "").strip()
    body: dict[str, Any] = {
        "name": customer_name,
        "phone": customer_phone,
        "address": customer_address,
        "province": receiver_province,
        "district": receiver_district,
        "commune": receiver_commune,
        "amount": int(amount),
        "value": int(value),
        "weight": int(weight_grams),
        "payer": "1",
        "config": "1",
        "service": "1",
        "product_type": "2",
        "products": product_lines,
        "soc": order_id,
        "carrier": str(carrier_code),
    }
    partner = (settings.superai_key or "").strip()
    if partner:
        body["partner"] = partner

    if pickup_code:
        body["pickup_code"] = pickup_code
    else:
        body["pickup_phone"] = (settings.superai_pickup_phone or "").strip()
        body["pickup_address"] = (settings.superai_pickup_address or "").strip()
        body["pickup_province"] = (settings.superai_pickup_province or "").strip()
        body["pickup_district"] = (settings.superai_pickup_district or "").strip()
        body["pickup_commune"] = (settings.superai_pickup_commune or "").strip()
        pname = (settings.superai_pickup_name or "").strip()
        if pname:
            body["pickup_name"] = pname
    return body


def build_webhook_callback_url() -> str:
    """
    URL công khai SuperAI sẽ POST cập nhật đơn về (kèm ?secret= nếu có cấu hình).
    Ưu tiên SUPERAI_WEBHOOK_BASE_URL → PUBLIC_API_BASE_URL → APP_BASE_URL.
    """
    base = (
        (settings.superai_webhook_base_url or "").strip()
        or (settings.public_api_base_url or "").strip()
        or (settings.app_base_url or "").strip()
    ).rstrip("/")
    # Public domain chạy Next.js → phải qua proxy /api/superai/webhook (không phải /api/v1).
    url = f"{base}/api/superai/webhook"
    secret = (settings.superai_webhook_secret or "").strip()
    if secret:
        url = f"{url}?secret={secret}"
    return url


def validate_pickup_config() -> None:
    """Raise SuperAIError if pickup is not configured."""
    if (settings.superai_pickup_code or "").strip():
        return
    required = [
        settings.superai_pickup_phone,
        settings.superai_pickup_address,
        settings.superai_pickup_province,
        settings.superai_pickup_district,
        settings.superai_pickup_commune,
    ]
    if not all((x or "").strip() for x in required):
        raise SuperAIError(
            "Chưa cấu hình điểm lấy hàng SuperAI. Đặt SUPERAI_PICKUP_CODE hoặc "
            "đủ các biến SUPERAI_PICKUP_PHONE, ADDRESS, PROVINCE, DISTRICT, COMMUNE trong .env."
        )


async def get_order_info(code: str, code_type: str = "1") -> dict[str, Any]:
    """
    GET /v1/platform/orders/info — tra cứu trạng thái vận chuyển thật + mã vận đơn.

    code_type: "1" = tra theo superai_code, "2" = tra theo soc (mã đơn của mình).
    Trả về dict `data` gồm: status, status_name, carrier_code, carrier_name,
    superai_code, superai_shortcode, soc. Raise SuperAIError khi lỗi.
    """
    token = (settings.superai_token or "").strip()
    if not token:
        raise SuperAIError("Chưa cấu hình SUPERAI_TOKEN.")
    if not (code or "").strip():
        raise SuperAIError("Thiếu mã tra cứu SuperAI.")
    url = f"{_base_url()}/v1/platform/orders/info"
    params = {"code": str(code).strip(), "type": str(code_type)}
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(url, headers=_headers(json_body=False), params=params)
    if r.status_code >= 400:
        raise SuperAIError(f"HTTP {r.status_code} khi tra cứu đơn SuperAI.", r.status_code)
    env = _parse_envelope(r.json())
    data = env.get("data")
    return data if isinstance(data, dict) else env


async def register_webhook(webhook_url: str) -> dict[str, Any]:
    """
    POST /v1/platform/webhooks/register — đăng ký Callback URL để SuperAI đẩy
    cập nhật đơn về. Lưu ý: chỉ áp dụng cho đơn phát sinh SAU khi đăng ký.
    """
    token = _webhook_token()
    if not token:
        raise SuperAIError("Chưa cấu hình SUPERAI_WEBHOOK_API_KEY (hoặc SUPERAI_TOKEN).")
    if not (webhook_url or "").strip():
        raise SuperAIError("Thiếu webhook_url.")
    url = f"{_base_url()}/v1/platform/webhooks/register"
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.post(url, headers=_headers(token=token), json={"webhook_url": webhook_url.strip()})
    if r.status_code >= 400:
        raise SuperAIError(f"HTTP {r.status_code} khi đăng ký webhook: {r.text[:300]}", r.status_code)
    return _parse_envelope(r.json())


async def get_webhook_info() -> dict[str, Any]:
    """GET /v1/platform/webhooks/info — xem cấu hình webhook hiện tại."""
    token = _webhook_token()
    if not token:
        raise SuperAIError("Chưa cấu hình SUPERAI_WEBHOOK_API_KEY (hoặc SUPERAI_TOKEN).")
    url = f"{_base_url()}/v1/platform/webhooks/info"
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.get(url, headers=_headers(json_body=False, token=token))
    if r.status_code >= 400:
        raise SuperAIError(f"HTTP {r.status_code} khi lấy thông tin webhook.", r.status_code)
    return _parse_envelope(r.json())


async def create_shipment(body: dict[str, Any]) -> dict[str, Any]:
    """POST /v1/platform/orders/create → data dict."""
    if not (settings.superai_token or "").strip():
        raise SuperAIError("Chưa cấu SUPERAI_TOKEN trong .env.")
    validate_pickup_config()
    url = f"{_base_url()}/v1/platform/orders/create"
    async with httpx.AsyncClient(timeout=60.0) as client:
        r = await client.post(url, headers=_headers(), json=body)
    if r.status_code >= 400:
        raise SuperAIError(f"HTTP {r.status_code}: {r.text[:500]}", r.status_code)
    data = r.json()
    env = _parse_envelope(data)
    inner = env.get("data")
    if not isinstance(inner, dict):
        raise SuperAIError("Phản hồi tạo đơn SuperAI thiếu trường data.")
    return inner
