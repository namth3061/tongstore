"""
reCAPTCHA v3 — classic https://www.google.com/recaptcha/api/siteverify
Skips verification when DEBUG=true (development mode).
"""
import logging

import httpx

from config import settings

logger = logging.getLogger(__name__)


async def verify_recaptcha(token: str | None, action: str | None = None) -> bool:
    """
    Verify a reCAPTCHA v3 token with Google's siteverify endpoint.
    """
    if settings.DEBUG:
        return True

    secret_key = (settings.recaptcha_secret_key or "").strip()
    token = (token or "").strip()

    if not secret_key or not token:
        logger.warning("recaptcha: missing secret or token")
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
        try:
            data = res.json()
        except Exception:
            logger.warning(
                "recaptcha: non-JSON response status=%s body=%s",
                res.status_code,
                res.text[:500],
            )
            return False

        success = data.get("success", False)
        if not success:
            logger.warning(
                "recaptcha: success=false error-codes=%s hostname=%s",
                data.get("error-codes"),
                data.get("hostname"),
            )
            return False

        if action:
            got = data.get("action")
            if got is None:
                logger.warning(
                    "recaptcha: success=true but action missing (use reCAPTCHA v3 score keys, not v2 checkbox keys)"
                )
                return False
            if got != action:
                logger.warning("recaptcha: action mismatch expected=%r got=%r", action, got)
                return False

        min_score = settings.recaptcha_min_score
        if min_score is not None:
            score = data.get("score")
            if score is None:
                logger.warning("recaptcha: RECAPTCHA_MIN_SCORE set but no score in response (not a v3 token?)")
                return False
            if float(score) < float(min_score):
                logger.warning("recaptcha: score=%s below min=%s", score, min_score)
                return False

        return True
    except Exception:
        logger.exception("recaptcha: request failed")
        return False
