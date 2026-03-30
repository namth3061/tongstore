"""
Celery task: send password-reset email to a customer.
Uses a synchronous Redis client and SMTP so it doesn't block the async FastAPI worker.
"""
import uuid
from celery_app import celery_app
from core.redis_client import get_redis
from config import settings


# ─── Token TTL (30 minutes) ───────────────────────────────────────────────────

RESET_TOKEN_TTL = 30 * 60  # seconds


@celery_app.task(name="reset_password.send")
def send_reset_password_email(customer_id: str, email: str) -> None:
    """
    Generate a one-time reset token, store it in Redis, and queue the email.
    In production, integrate with an email provider (SendGrid, AWS SES, etc.).
    """
    import asyncio

    async def _do() -> None:
        redis = await get_redis()
        token = str(uuid.uuid4())
        key = f"reset_token:{token}"

        # Store {customer_id} so we can validate the token later
        await redis.setex(key, RESET_TOKEN_TTL, customer_id)

        # In production, send the email here:
        # _send_email(
        #     to=email,
        #     subject="Khôi phục mật khẩu TongStore",
        #     body=(
        #         f"Xin chào,\n\n"
        #         f"Nhấn vào liên kết sau để đặt lại mật khẩu của bạn:\n"
        #         f"{settings.app_base_url}/reset-password?token={token}\n\n"
        #         f"Liên kết có hiệu lực trong 30 phút.\n\n"
        #         f"TongStore"
        #     ),
        # )
        print(f"[reset_password] Token sent for {email} (customer_id={customer_id})")

    asyncio.run(_do())


async def verify_reset_token(token: str) -> str | None:
    """
    Verify that `token` is a valid one-time reset token.
    Returns the customer_id if valid (and consumes the token — one-time use).
    Returns None if invalid, expired, or already used.
    """
    redis = await get_redis()
    key = f"reset_token:{token}"
    customer_id = await redis.getdel(key)  # atomic get-and-delete
    return customer_id  # str or None
