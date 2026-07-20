"""
Auth cache helpers — store / retrieve / invalidate auth tokens in Redis.

Key scheme:
  auth:access:<user_id>  →  the active access token for that user
  auth:refresh:<user_id> →  the active refresh token for that user
  auth:token:<user_id>   →  legacy alias for access token (backward compat)

Namespace is partitioned by token type to support both access + refresh rotation.
"""
import hmac

from config.config import settings
from core.redis_client import get_redis


AUTH_KEY_PREFIX = settings.redis_auth_prefix  # "auth:"
# Access-token cache must live at least as long as the JWT remains valid; otherwise
# decode_access_token succeeds but is_token_valid fails → "Token has been revoked".
ACCESS_CACHE_TTL = max(
    settings.redis_auth_ttl_seconds,
    settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
)


def _access_key(user_id: str) -> str:
    return f"{AUTH_KEY_PREFIX}access:{user_id}"


def _refresh_key(user_id: str) -> str:
    return f"{AUTH_KEY_PREFIX}refresh:{user_id}"


def _legacy_key(user_id: str) -> str:
    """Backward-compatible key used by existing code."""
    return f"{AUTH_KEY_PREFIX}token:{user_id}"


# ── Access token ────────────────────────────────────────────────────────────

async def cache_token(user_id: str, token: str) -> None:
    """Store (or refresh) the active access token for a user."""
    client = await get_redis()
    # Write to both legacy key (compat) and new key
    await client.setex(_legacy_key(user_id), ACCESS_CACHE_TTL, token)
    await client.setex(_access_key(user_id), ACCESS_CACHE_TTL, token)


async def get_cached_token(user_id: str) -> str | None:
    """Return the cached access token for a user, or None if not found / expired."""
    client = await get_redis()
    return await client.get(_legacy_key(user_id)) or await client.get(_access_key(user_id))


async def is_token_valid(user_id: str, token: str) -> bool:
    """True when the given access token matches the one stored in Redis."""
    cached = await get_cached_token(user_id)
    if cached is None or token is None:
        return False
    # Constant-time compare so token matching can't be probed via response timing.
    return hmac.compare_digest(str(cached), str(token))


# ── Refresh token ────────────────────────────────────────────────────────────

async def cache_refresh_token(user_id: str, token: str, ttl_seconds: int | None = None) -> None:
    """
    Store the active refresh token for a user.
    ttl_seconds defaults to staff refresh lifetime (JWT_REFRESH_TOKEN_EXPIRE_DAYS).
    Callers for customers should pass customer refresh TTL in seconds.
    """
    client = await get_redis()
    ttl = ttl_seconds if ttl_seconds is not None else settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS * 86400
    await client.setex(_refresh_key(user_id), ttl, token)


async def get_cached_refresh_token(user_id: str) -> str | None:
    """Return the cached refresh token for a user, or None."""
    client = await get_redis()
    return await client.get(_refresh_key(user_id))


async def is_refresh_token_valid(user_id: str, token: str) -> bool:
    """True when the given refresh token matches the one stored in Redis."""
    cached = await get_cached_refresh_token(user_id)
    if cached is None or token is None:
        return False
    # Constant-time compare so token matching can't be probed via response timing.
    return hmac.compare_digest(str(cached), str(token))


# ── Logout (invalidate both) ─────────────────────────────────────────────────

async def invalidate_token(user_id: str) -> None:
    """Remove both access and refresh tokens for a user (logout)."""
    client = await get_redis()
    await client.delete(_legacy_key(user_id))
    await client.delete(_access_key(user_id))
    await client.delete(_refresh_key(user_id))
