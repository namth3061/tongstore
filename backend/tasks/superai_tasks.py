"""
Celery task tự động crawl đơn SuperAI về DB.

Lý do: đơn tạo TAY trên portal (khachhang.superai.vn) KHÔNG được SuperAI đẩy về
qua webhook (webhook chỉ bắn cho đơn tạo qua Platform API kèm partner code). Nên
để tự bắt đơn portal, phải kéo (pull) định kỳ bằng API nội bộ mysupership.

Lịch chạy khai báo ở celery_app.conf.beat_schedule ("superai-crawl-every-5min").
"""
import asyncio
import logging
from datetime import date, timedelta

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from celery_app import celery_app
from config import settings
from scripts.crawl_superai_orders import crawl

logger = logging.getLogger(__name__)


async def _run(days: int) -> tuple[int, int, int]:
    # Engine/sessionmaker MỚI mỗi lần chạy: asyncpg gắn connection vào event loop,
    # mà mỗi task Celery chạy asyncio.run() với loop riêng → phải tránh dùng lại
    # engine global (sẽ lỗi 'Future attached to a different loop').
    engine = create_async_engine(settings.DATABASE_URL, pool_pre_ping=True)
    factory = async_sessionmaker(engine, expire_on_commit=False, autoflush=False)
    try:
        today = date.today()
        begin = (today - timedelta(days=max(0, days))).isoformat()
        end = today.isoformat()
        return await crawl(begin, end, session_factory=factory)
    finally:
        await engine.dispose()


@celery_app.task(name="superai.crawl_recent")
def crawl_recent(days: int = 2) -> dict:
    """
    Crawl đơn SuperAI trong `days` ngày gần nhất (mặc định 2 để bắt kịp đơn mới
    + cập nhật trạng thái). Upsert theo code nên chạy lặp lại an toàn (idempotent).
    """
    try:
        seen, upserted, deleted = asyncio.run(_run(days))
    except Exception:
        logger.exception("SuperAI crawl_recent thất bại")
        raise
    logger.info("SuperAI crawl_recent: quét=%s upsert=%s xoá=%s (days=%s)", seen, upserted, deleted, days)
    return {"seen": seen, "upserted": upserted, "deleted": deleted, "days": days}
