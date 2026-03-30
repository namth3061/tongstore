import asyncio
from asyncpg import create_pool

async def test():
    try:
        p = await create_pool(
            "postgresql://postgres:123456@localhost:5432/tongstore",
            min_size=1,
            command_timeout=5,
        )
        async with p.acquire() as c:
            r = await c.fetchval("SELECT 1")
            print("CONNECTION OK:", r)
        await p.close()
    except Exception as e:
        print("CONNECTION FAILED:", type(e).__name__, str(e))

asyncio.run(test())
