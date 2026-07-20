"""
TongStore FastAPI Backend
Clean Architecture: Route → Controller → Service → Repo → PostgreSQL
"""
import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from config import settings
from route import api_router  # /api/v1 + /api (legacy)
from core.redis_client import get_redis, close_redis


# ─── Lifespan ───────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app):
    """Startup → run app → shutdown."""
    # Verify Redis on startup, but never let it block the app from serving:
    # wait_for caps the ping so a hung/broken Redis degrades instead of hanging startup.
    try:
        redis = await get_redis()
        await asyncio.wait_for(redis.ping(), timeout=3)
        print("[startup] Redis connected")
    except Exception as exc:
        print(f"[startup] Redis unavailable — auth cache disabled: {exc}")

    yield

    # Close Redis on shutdown
    await close_redis()
    print("[shutdown] Redis connection closed")


# ─── App ────────────────────────────────────────────────────────────────────────

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="API cho ứng dụng bán hàng TongStore",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files: /uploads/*
UPLOADS_DIR = Path(__file__).resolve().parent / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# ─── Routes ────────────────────────────────────────────────────────────────────

app.include_router(api_router)


# ─── System ────────────────────────────────────────────────────────────────────

@app.get("/health", tags=["System"])
async def health():
    return {"status": "ok", "version": settings.APP_VERSION}


# ─── Run ────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
