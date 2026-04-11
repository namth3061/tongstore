"""
Admin upload router — handles multi-file product media uploads.
Prefix: /api/v1/admin/uploads
Access: ADMIN (via admin_auth_required)
"""
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from starlette.requests import Request

from config.config import settings
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/uploads", tags=["Admin Uploads"])

# backend/uploads/media
UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "uploads" / "media"
UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)

ALLOWED_PREFIXES = ("image/", "video/")


def _public_upload_base_url() -> str:
    explicit = (settings.public_api_base_url or "").strip().rstrip("/")
    if explicit:
        return explicit
    app = (settings.app_base_url or "").strip().rstrip("/")
    if not app:
        return ""
    lower = app.lower()
    if "localhost" in lower or "127.0.0.1" in lower:
        return ""
    return app


def _public_upload_file_url(request: Request, file_name: str) -> str:
    base = _public_upload_base_url()
    if base:
        return f"{base}/uploads/media/{file_name}"
    return str(request.url_for("uploads", path=f"media/{file_name}"))


@router.post("/media")
async def admin_upload_product_media(
    request: Request,
    files: list[UploadFile] = File(...),
    _: CurrentAdmin = Depends(admin_auth_required),
):
    """Upload multiple image/video files and return public URLs."""
    if not files:
        raise HTTPException(status_code=400, detail="Chưa có tệp nào được tải lên")

    saved = []

    for f in files:
        content_type = f.content_type or ""
        if not any(content_type.startswith(prefix) for prefix in ALLOWED_PREFIXES):
            raise HTTPException(
                status_code=400,
                detail=f"Định dạng tệp không được hỗ trợ: {content_type or 'không xác định'}",
            )

        suffix = Path(f.filename or "").suffix.lower() or ".bin"
        file_name = f"{uuid4().hex}{suffix}"
        target = UPLOAD_ROOT / file_name

        file_bytes = await f.read()
        if not file_bytes:
            raise HTTPException(status_code=400, detail="Không cho phép tải lên tệp rỗng")

        target.write_bytes(file_bytes)

        public_url = _public_upload_file_url(request, file_name)
        media_type = "video" if content_type.startswith("video/") else "image"

        saved.append(
            {
                "filename": file_name,
                "original_name": f.filename,
                "content_type": content_type,
                "url": public_url,
                "type": media_type,
            }
        )

    return {"files": saved, "total": len(saved)}
