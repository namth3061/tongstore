"""
Redis client — async connection pool using redis-py.
"""
import redis.asyncio as redis

from config.config import settings


# ── Global connection pool ────────────────────────────────────────────────────

_redis_pool: redis.Redis | None = None


async def get_redis() -> redis.Redis:
    """Return the shared async Redis client (singleton pool)."""
    global _redis_pool
    if _redis_pool is None:
        _redis_pool = redis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            # Bounded timeouts: without these, a Redis that accepts the TCP connection
            # but never answers (broken/half-open server) hangs every call forever —
            # including the startup ping, which then blocks the whole app from binding.
            socket_connect_timeout=2,
            socket_timeout=2,
        )
    return _redis_pool


async def close_redis() -> None:
    """Close the Redis connection pool. Call on app shutdown."""
    global _redis_pool
    if _redis_pool is not None:
        await _redis_pool.close()
        _redis_pool = None
