import sys

from celery import Celery

from config import settings

IS_WINDOWS = sys.platform == "win32"
WORKER_POOL = "solo" if IS_WINDOWS else "prefork"
WORKER_CONCURRENCY = 1 if IS_WINDOWS else 4


def _redis_backend_url(redis_url: str) -> str:
    # Use DB 1 as Celery result backend when broker is DB 0.
    if redis_url.endswith("/0"):
        return f"{redis_url[:-2]}/1"
    return redis_url


include_files = [
    "tasks.product_tasks",
    "tasks.superai_tasks",
]

# RUN COMMAND (Windows):
# celery -A celery_app.celery_app worker --loglevel=info --pool=solo -Q product_quantity_queue
# RUN COMMAND (Linux/Mac):
# celery -A celery_app.celery_app worker --loglevel=info -Q product_quantity_queue -c 4

celery_app = Celery(
    "tasks",
    broker=settings.REDIS_URL,
    backend=_redis_backend_url(settings.REDIS_URL),
    include=include_files,
)

celery_app.conf.update(
    result_expires=180,
    task_ignore_result=True,
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    worker_prefetch_multiplier=1,
    worker_pool=WORKER_POOL,
    worker_concurrency=WORKER_CONCURRENCY,
    # Ensure the actual task name used in tasks/product_tasks.py
    # is routed to the same queue consumed by worker (-Q product_quantity_queue).
    task_routes={
        "stock.sync": {"queue": "product_quantity_queue"},
        "superai.crawl_recent": {"queue": "product_quantity_queue"},
    },
    task_default_queue="product_quantity_queue",
    timezone="UTC",
    enable_utc=True,
    # Beat: kéo đơn SuperAI (đơn tạo trên portal không có webhook).
    beat_schedule={
        # Đơn MỚI: quét 2 ngày gần nhất, mỗi 5 phút.
        "superai-crawl-every-5min": {
            "task": "superai.crawl_recent",
            "schedule": 300.0,  # giây
            "kwargs": {"days": 2},
            "options": {"queue": "product_quantity_queue"},
        },
        # REFRESH trạng thái đơn CŨ: quét 30 ngày (theo ngày tạo), mỗi 30 phút.
        # API chỉ lọc theo ngày-tạo nên phải quét lại cửa sổ rộng để cập nhật trạng thái.
        "superai-refresh-30d-every-30min": {
            "task": "superai.crawl_recent",
            "schedule": 1800.0,  # giây
            "kwargs": {"days": 30},
            "options": {"queue": "product_quantity_queue"},
        },
    },
)

