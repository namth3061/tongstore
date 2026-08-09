"""
SuperaiOrderService — nhận payload webhook SuperAI, upsert vào superai_orders,
và đồng bộ ngược đơn nội bộ nếu soc trùng orders.id.
"""
import json
from datetime import date, datetime, timedelta

from config.helper import normalize_vn_phone
from core.baseservice import BaseService
from features.models import SuperaiOrder
from features.superai.superai_order_repo import SuperaiOrderRepo


def _to_int(v) -> int:
    try:
        if v is None or v == "":
            return 0
        return int(float(v))
    except (TypeError, ValueError):
        return 0


def _s(v, limit: int | None = None) -> str | None:
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    return s[:limit] if limit else s


class SuperaiOrderService(BaseService[SuperaiOrder]):
    def __init__(self, repo: SuperaiOrderRepo):
        super().__init__(repo)
        self._repo: SuperaiOrderRepo = repo

    def _map_payload(self, p: dict) -> dict:
        """Payload webhook → cột superai_orders. Nhận cả các tên trường có thể có."""
        return {
            "shortcode": _s(p.get("shortcode"), 40),
            "soc": _s(p.get("soc"), 64),
            "carrier_code": _s(p.get("carrier_code") or p.get("carrier"), 40),
            "carrier_name": _s(p.get("carrier_name"), 80),
            "receiver_name": _s(p.get("name"), 120),
            "receiver_phone": _s(p.get("phone"), 30),
            "receiver_address": _s(p.get("address"), 500),
            "amount": _to_int(p.get("amount") or p.get("cod")),
            "weight": _to_int(p.get("weight")),
            "fee": _to_int(p.get("fshipment") or p.get("fee")),
            "status": _s(p.get("status"), 40),
            "status_name": _s(p.get("status_name"), 120),
            "reason_code": _s(p.get("reason_code"), 40),
            "reason_text": _s(p.get("reason_text"), 255),
            "last_event_type": _s(p.get("type"), 40),
            "sa_created_at": _s(p.get("created_at"), 40),
            "sa_updated_at": _s(p.get("updated_at"), 40),
            "sa_pushed_at": _s(p.get("pushed_at"), 40),
            "raw": json.dumps(p, ensure_ascii=False)[:8000],
        }

    async def ingest_webhook(self, payload: dict) -> SuperaiOrder | None:
        """Upsert 1 sự kiện webhook. Trả None nếu payload thiếu `code`."""
        code = _s(payload.get("code") or payload.get("superai_code"), 120)
        if not code:
            return None

        fields = self._map_payload(payload)

        existing = await self._repo.get_by_superai_code(code)
        if existing:
            # Giữ giá trị cũ khi payload mới không có (webhook update_weight có thể thiếu tên/địa chỉ).
            patch = {k: v for k, v in fields.items() if v not in (None, 0) or k in ("amount", "weight", "fee")}
            row = await self._repo.update(existing.id, **patch)
        else:
            row = await self._repo.create(superai_code=code, **fields)

        # Liên kết + đồng bộ ngược đơn nội bộ nếu soc = orders.id.
        soc = fields.get("soc")
        if soc:
            local = await self._repo.find_local_order(soc)
            if local:
                if row and row.order_id != local.id:
                    await self._repo.update(row.id, order_id=local.id)
                order_patch: dict = {"superai_superai_code": code}
                if fields.get("shortcode"):
                    order_patch["superai_shortcode"] = fields["shortcode"]
                if fields.get("carrier_name"):
                    order_patch["superai_carrier_name"] = fields["carrier_name"]
                if fields.get("carrier_code"):
                    order_patch["superai_carrier_tracking"] = fields["carrier_code"]
                for k, v in order_patch.items():
                    setattr(local, k, v)
                await self._repo._session.flush()
        return row

    async def list_orders(
        self, skip: int = 0, limit: int = 20, status: str | None = None, search: str | None = None
    ) -> tuple[list[SuperaiOrder], int]:
        return await self._repo.list_paginated(skip=skip, limit=limit, status=status, search=search)

    async def reconcile_deleted(self, begin: str, end: str, present_codes: set[str]) -> int:
        """
        Xoá hẳn đơn đã bị xoá trên SuperAI: trong cửa sổ ngày-tạo [begin, end],
        đơn nào có trong DB mà KHÔNG có trong `present_codes` (mã SuperAI vừa trả
        về khi crawl) → đã bị xoá bên SuperAI → hard-delete.

        An toàn: caller CHỈ gọi khi crawl chạy trọn cửa sổ; và nếu present_codes
        rỗng thì return 0 (tránh xoá sạch khi API lỗi trả rỗng).
        """
        if not present_codes:
            return 0
        end_exclusive = (date.fromisoformat(end) + timedelta(days=1)).isoformat()
        db_codes = await self._repo.codes_created_between(begin, end_exclusive)
        stale = db_codes - set(present_codes)
        if not stale:
            return 0
        return await self._repo.hard_delete_by_codes(stale)

    @staticmethod
    def extract_items(raw: str | None) -> list[dict]:
        """Lấy danh sách sản phẩm từ payload thô.

        Ưu tiên mảng `products` (đơn tạo qua Platform API kèm số lượng). Nếu
        rỗng thì tách từ chuỗi `product` của cổng SuperAI — chuỗi này gộp nhiều
        sản phẩm bằng ' + ', mỗi phần gồm mã SKU + tên (phân tách bằng tab/':'/
        khoảng trắng). Chuỗi không kèm số lượng → mặc định 1.
        """
        if not raw:
            return []
        try:
            data = json.loads(raw)
        except (ValueError, TypeError):
            return []
        if not isinstance(data, dict):
            return []
        products = data.get("products")
        if isinstance(products, list) and products:
            items = []
            for p in products:
                if not isinstance(p, dict):
                    continue
                items.append({
                    "name": _s(p.get("name")) or "Sản phẩm",
                    "quantity": _to_int(p.get("quantity")) or 1,
                })
            if items:
                return items
        # Fallback: chuỗi `product` dạng "SKU<tab>Tên + SKU<tab>Tên".
        text = _s(data.get("product"))
        if not text:
            return []
        items = []
        for part in text.split(" + "):
            name = " ".join(part.split())  # gộp tab/khoảng trắng thừa
            if name:
                items.append({"name": name, "quantity": 1})
        return items

    # Cửa sổ ước lượng thời gian giao (ngày lịch, tính từ mốc lấy hàng/tạo đơn).
    # SuperAI không trả ETA → hiển thị dạng khoảng cho trung thực. Chỉnh ở đây nếu đổi SLA.
    _ETA_MIN_DAYS = 2
    _ETA_MAX_DAYS = 4
    # Đơn đã kết thúc (đã giao / huỷ / trả) → không hiển thị dự kiến giao nữa.
    _ETA_TERMINAL_KEYWORDS = ("toàn bộ", "đối soát", "hủy", "huỷ", "trả", "không giao")

    @staticmethod
    def _parse_date(s) -> date | None:
        """Lấy phần ngày từ chuỗi 'YYYY-MM-DD ...' hoặc ISO. Trả None nếu không hợp lệ."""
        if not s:
            return None
        try:
            return datetime.strptime(str(s).strip()[:10], "%Y-%m-%d").date()
        except (ValueError, TypeError):
            return None

    @classmethod
    def estimate_delivery(cls, raw: str | None, status_name: str | None) -> dict:
        """Ước lượng ngày dự kiến giao (SuperAI không cung cấp ETA).

        Mốc = picked_at (đã lấy hàng) hoặc created_at; dự kiến = mốc + [MIN, MAX] ngày.
        Trả {} khi đơn đã kết thúc, thiếu dữ liệu ngày, hoặc payload lỗi."""
        if status_name:
            low = status_name.lower()
            if any(k in low for k in cls._ETA_TERMINAL_KEYWORDS):
                return {}
        if not raw:
            return {}
        try:
            data = json.loads(raw)
        except (ValueError, TypeError):
            return {}
        if not isinstance(data, dict):
            return {}
        base = cls._parse_date(data.get("picked_at")) or cls._parse_date(data.get("created_at"))
        if not base:
            return {}
        return {
            "est_delivery_from": (base + timedelta(days=cls._ETA_MIN_DAYS)).isoformat(),
            "est_delivery_to": (base + timedelta(days=cls._ETA_MAX_DAYS)).isoformat(),
        }

    @staticmethod
    def extract_tracking(raw: str | None) -> dict:
        """Lấy thông tin theo dõi hành trình từ payload thô: trạng thái chi tiết
        của ĐVVC + link tra cứu hành trình trên trang ĐVVC (viettelpost/spx/…).
        SuperAI KHÔNG cung cấp SĐT người giao hàng — số này chỉ hiện trên trang
        ĐVVC (theo link_tracking)."""
        if not raw:
            return {}
        try:
            data = json.loads(raw)
        except (ValueError, TypeError):
            return {}
        if not isinstance(data, dict):
            return {}
        return {
            "carrier_status_name": _s(data.get("carrier_status_name")),
            "link_tracking": _s(data.get("link_tracking")),
        }

    async def track_by_phone(self, phone: str) -> list[SuperaiOrder]:
        """Tra cứu công khai theo SĐT người nhận — chỉ đơn SuperAI."""
        normalized = normalize_vn_phone(phone)
        core = normalized[-9:] if len(normalized) >= 9 else normalized
        if not core:
            return []
        return await self._repo.get_by_phone(core)
