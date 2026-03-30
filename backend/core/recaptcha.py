"""
reCAPTCHA v3 verification utility.
Skips verification when DEBUG=true (development mode).
"""
import httpx
from config import settings


async def verify_recaptcha(token: str | None, action: str | None = None) -> bool:
    """
    Verify a reCAPTCHA v3 token with Google.
    Returns True if valid, False if invalid.
    Skips verification entirely when DEBUG=true.
    """
    if settings.DEBUG:
        return True  # bypass in dev

    secret_key = settings.recaptcha_secret_key
    if not secret_key or not token:
        return False

    try:
        async with httpx.AsyncClient() as client:
            res = await client.post(
                "https://www.google.com/recaptcha/api/siteverify",
                data={
                    "secret": secret_key,
                    "response": token,
                },
                timeout=10.0,
            )
        data = res.json()
        success = data.get("success", False)
        if not success:
            return False
        if action:
            # Verify the action matches
            return data.get("action") == action
        return True
    except Exception:
        return False
