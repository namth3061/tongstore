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
        )
    return _redis_pool


async def close_redis() -> None:
    """Close the Redis connection pool. Call on app shutdown."""
    global _redis_pool
    if _redis_pool is not None:
        await _redis_pool.close()
        _redis_pool = None
