"""
Telegram notification service.

Sends formatted order alerts to a configured admin group/channel.
Can be called as a fire-and-forget background task (uses asyncio.create_task)
so it never blocks the HTTP response.

Setup:
  1. Create a bot: message @BotFather on Telegram → /newbot → copy the token.
  2. Create a group, add the bot, and get the chat_id:
       - Add @userinfobot or @getidsbot to the group to see the numeric chat_id.
       - Or: forward a message from the group to @userinfobot.
  3. Add the values to .env:
       TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
       TELEGRAM_CHAT_ID=-1001234567890
  4. Set TELEGRAM_ENABLED=true to activate.
"""

from __future__ import annotations

import asyncio
import logging
import textwrap
from typing import TYPE_CHECKING

import httpx

from config.config import settings

if TYPE_CHECKING:
    from features.order_model import Order

logger = logging.getLogger(__name__)

# ── helpers ────────────────────────────────────────────────────────────────────

def _fmt_vnd(amount: int) -> str:
    """Format an integer VND amount as a human-readable string."""
    return f"{amount:,} đ".replace(",", ".")


def _item_product_label(item) -> str:
    """Resolve display name for an order line (Pydantic response or ORM row)."""
    name = getattr(item, "product_name", None)
    if name:
        return name
    product = getattr(item, "product", None)
    if product is not None:
        return getattr(product, "name", None) or getattr(item, "product_id", "N/A")
    return getattr(item, "product_id", "N/A")


def _build_order_text(order: Order, *, created_by: str = "Khách hàng") -> str:
    """Build a nicely formatted Telegram message for a new order."""
    status_label = getattr(order.status, "value", order.status)
    status_emoji = {
        "pending":    "🕐",
        "ordering":   "🛒",
        "confirmed":  "✅",
        "shipping":   "🚚",
        "delivered":  "📦",
        "cancelled":  "❌",
    }.get(status_label, "📋")

    lines = [
        f"{'='*50}",
        f"  🆕 ĐƠN HÀNG MỚI #{order.id[:8].upper()}",
        f"{'='*50}",
        "",
        f"📌 Trạng thái : {status_emoji} {status_label.upper()}",
        f"👤 Người tạo  : {created_by}",
        "",
        f"👨 Khách hàng : {order.customer_name or 'N/A'}",
        f"📞 Điện thoại : {order.customer_phone or 'N/A'}",
        f"🏠 Địa chỉ    : {order.customer_address or 'N/A'}",
        "",
        f"{'─'*50}",
        f"  📦 CHI TIẾT SẢN PHẨM",
        f"{'─'*50}",
    ]

    if order.items:
        for i, item in enumerate(order.items, 1):
            product_name = _item_product_label(item)
            size_label   = f" (Size: {item.size})" if item.size else ""
            lines.append(
                f"  {i}. {product_name}{size_label}"
            )
            lines.append(
                f"     Số lượng: {item.quantity}  ×  {_fmt_vnd(item.price_at_purchase)}"
            )
    else:
        lines.append("  (không có sản phẩm)")

    lines += [
        "",
        f"{'─'*50}",
        f"  💰 TÓM TẮT",
        f"{'─'*50}",
        f"  Tạm tính : {_fmt_vnd(order.subtotal)}",
        f"  Thuế ({settings.tax_percent}%) : {_fmt_vnd(order.tax)}",
        f"  {'─'*20}",
        f"  TỔNG CỘNG : {_fmt_vnd(order.total)}",
        f"{'─'*50}",
    ]

    return "\n".join(lines)


async def _send_message(text: str) -> bool:
    """Send a message directly via the Telegram Bot API (synchronous httpx)."""
    token  = settings.telegram_bot_token
    chat_id = settings.telegram_chat_id

    if not token or not chat_id:
        logger.warning(
            "Telegram notification skipped: BOT_TOKEN or CHAT_ID not configured."
        )
        return False

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {
        "chat_id": chat_id,
        "text":    text,
        "parse_mode": "HTML",
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(url, json=payload)
        resp.raise_for_status()
        logger.info("Telegram notification sent successfully.")
        return True
    except httpx.HTTPStatusError as exc:
        logger.error(
            "Telegram API error %s: %s", exc.response.status_code, exc.response.text
        )
    except httpx.RequestError as exc:
        logger.error("Telegram request failed: %s", exc)
    except Exception as exc:
        logger.error("Telegram notification failed unexpectedly: %s", exc)

    return False


# ── public API ────────────────────────────────────────────────────────────────

def notify_order_created(order: Order, *, created_by: str = "Khách hàng") -> None:
    """
    Fire-and-forget: sends a Telegram message for a new order without blocking.
    Call this right after `create_order` succeeds.
    """
    if not settings.telegram_enabled:
        return

    text = _build_order_text(order, created_by=created_by)
    # Schedule in the background so it never delays the HTTP response.
    asyncio.create_task(_send_message(text))
