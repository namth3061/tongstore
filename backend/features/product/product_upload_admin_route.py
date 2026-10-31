"""
Upload routes for product/slide/settings media.

Preferred flow (presigned, no RAM buffering, no proxy body limits):
  1. POST /api/v1/admin/uploads/presign   (ADMIN)  → one signed PUT URL per file
  2. PUT  /api/v1/uploads/direct/{name}?… (signature-only, no Bearer)
     Browser sends the raw file body straight to FastAPI (bypasses Next.js proxy);
     the body is streamed to disk in chunks.

Legacy: POST /api/v1/admin/uploads/media (multipart) — still works, now streams to disk.
"""
import hashlib
import hmac
import os
import re
import shutil
import time
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field
from starlette.requests import Request

from config.config import settings
from core.auth_admin import admin_auth_required, CurrentAdmin

router = APIRouter(prefix="/admin/uploads", tags=["Admin Uploads"])
# Public (signature-protected) router for the direct PUT — no admin Bearer needed.
direct_router = APIRouter(prefix="/uploads", tags=["Uploads"])

# backend/uploads/media
UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "uploads" / "media"
UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)

ALLOWED_PREFIXES = ("image/", "video/")
CHUNK_SIZE = 1024 * 1024  # 1 MiB
_FILE_NAME_RE = re.compile(r"^[0-9a-f]{32}\.[a-z0-9]{1,10}$")
_SUFFIX_RE = re.compile(r"^\.[a-z0-9]{1,10}$")
_MAX_FILES_PER_PRESIGN = 50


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


def _media_type(content_type: str) -> str:
    return "video" if content_type.startswith("video/") else "image"


def _max_bytes_for(content_type: str) -> int:
    mb = settings.upload_max_video_mb if content_type.startswith("video/") else settings.upload_max_image_mb
    return int(mb) * 1024 * 1024


def _ensure_allowed(content_type: str) -> None:
    if not any(content_type.startswith(prefix) for prefix in ALLOWED_PREFIXES):
        raise HTTPException(
            status_code=400,
            detail=f"Định dạng tệp không được hỗ trợ: {content_type or 'không xác định'}",
        )


def _safe_suffix(filename: str | None) -> str:
    suffix = Path(filename or "").suffix.lower()
    return suffix if _SUFFIX_RE.match(suffix) else ".bin"


def _sign(file_name: str, content_type: str, max_bytes: int, exp: int) -> str:
    msg = f"{file_name}|{content_type}|{max_bytes}|{exp}".encode()
    return hmac.new(settings.JWT_SECRET_KEY.encode(), msg, hashlib.sha256).hexdigest()


# ── Presign ─────────────────────────────────────────────────────────────────────

class PresignFileIn(BaseModel):
    name: str = Field(default="", max_length=255)
    content_type: str = Field(..., max_length=127)
    size: int = Field(..., gt=0)


class PresignIn(BaseModel):
    files: list[PresignFileIn] = Field(..., min_length=1)


@router.post("/presign")
async def admin_presign_uploads(
    payload: PresignIn,
    request: Request,
    _: CurrentAdmin = Depends(admin_auth_required),
):
    """Return one short-lived signed PUT URL per file."""
    if len(payload.files) > _MAX_FILES_PER_PRESIGN:
        raise HTTPException(status_code=400, detail=f"Tối đa {_MAX_FILES_PER_PRESIGN} tệp mỗi lần")

    exp = int(time.time()) + int(settings.upload_presign_ttl_seconds)
    base = _public_upload_base_url()
    items = []

    for f in payload.files:
        content_type = f.content_type.strip().lower()
        _ensure_allowed(content_type)
        max_bytes = _max_bytes_for(content_type)
        if f.size > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"Tệp {f.name or ''} vượt quá giới hạn {max_bytes // (1024 * 1024)}MB",
            )

        file_name = f"{uuid4().hex}{_safe_suffix(f.name)}"
        sig = _sign(file_name, content_type, max_bytes, exp)
        path = f"/api/v1/uploads/direct/{file_name}"
        upload_base = base or str(request.base_url).rstrip("/")
        upload_url = f"{upload_base}{path}?exp={exp}&max={max_bytes}&sig={sig}"

        items.append(
            {
                "upload_url": upload_url,
                "upload_path": f"{path}?exp={exp}&max={max_bytes}&sig={sig}",
                "method": "PUT",
                "headers": {"Content-Type": content_type},
                "filename": file_name,
                "original_name": f.name,
                "content_type": content_type,
                "url": _public_upload_file_url(request, file_name),
                "type": _media_type(content_type),
                "expires_at": exp,
            }
        )

    return {"files": items, "total": len(items)}


# ── Direct PUT (signature-protected) ────────────────────────────────────────────

@direct_router.put("/direct/{file_name}")
async def direct_upload(file_name: str, exp: int, max: int, sig: str, request: Request):
    """Stream the raw request body to disk. Auth = HMAC signature from /presign."""
    if not _FILE_NAME_RE.match(file_name):
        raise HTTPException(status_code=400, detail="Tên tệp không hợp lệ")

    content_type = (request.headers.get("content-type") or "").split(";")[0].strip().lower()
    expected = _sign(file_name, content_type, max, exp)
    if not hmac.compare_digest(expected, sig):
        raise HTTPException(status_code=403, detail="Chữ ký upload không hợp lệ")
    if exp < int(time.time()):
        raise HTTPException(status_code=403, detail="Link upload đã hết hạn")

    declared = request.headers.get("content-length")
    if declared and declared.isdigit() and int(declared) > max:
        raise HTTPException(status_code=413, detail="Tệp vượt quá dung lượng cho phép")

    target = UPLOAD_ROOT / file_name
    if target.exists():
        raise HTTPException(status_code=409, detail="Link upload đã được sử dụng")

    part = target.with_name(target.name + ".part")
    written = 0
    try:
        # 'xb' → fails if another request is already writing this name (one-time URL).
        with open(part, "xb") as out:
            async for chunk in request.stream():
                if not chunk:
                    continue
                written += len(chunk)
                if written > max:
                    raise HTTPException(status_code=413, detail="Tệp vượt quá dung lượng cho phép")
                out.write(chunk)
        if written == 0:
            raise HTTPException(status_code=400, detail="Không cho phép tải lên tệp rỗng")
        os.replace(part, target)
    except FileExistsError:
        raise HTTPException(status_code=409, detail="Link upload đang được sử dụng")
    except BaseException:
        part.unlink(missing_ok=True)
        raise

    return {
        "filename": file_name,
        "content_type": content_type,
        "size": written,
        "url": _public_upload_file_url(request, file_name),
        "type": _media_type(content_type),
    }


# ── Legacy multipart upload ─────────────────────────────────────────────────────

@router.post("/media")
async def admin_upload_product_media(
    request: Request,
    files: list[UploadFile] = File(...),
    _: CurrentAdmin = Depends(admin_auth_required),
):
    """Upload multiple image/video files and return public URLs (legacy; prefer /presign)."""
    if not files:
        raise HTTPException(status_code=400, detail="Chưa có tệp nào được tải lên")

    saved = []

    for f in files:
        content_type = f.content_type or ""
        _ensure_allowed(content_type)

        file_name = f"{uuid4().hex}{_safe_suffix(f.filename)}"
        target = UPLOAD_ROOT / file_name

        # Stream the spooled temp file to disk instead of reading it into RAM.
        with open(target, "wb") as out:
            shutil.copyfileobj(f.file, out, CHUNK_SIZE)
        if target.stat().st_size == 0:
            target.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail="Không cho phép tải lên tệp rỗng")

        saved.append(
            {
                "filename": file_name,
                "original_name": f.filename,
                "content_type": content_type,
                "url": _public_upload_file_url(request, file_name),
                "type": _media_type(content_type),
            }
        )

    return {"files": saved, "total": len(saved)}
