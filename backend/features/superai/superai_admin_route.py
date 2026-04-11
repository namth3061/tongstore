"""
Admin proxy for SuperAI carrier list (token stays on server).
Prefix: /api/v1/admin/shipping/superai
"""
from fastapi import APIRouter, Depends, HTTPException, status

from core.auth_admin import CurrentAdmin, admin_auth_required
from features.superai.superai_client import SuperAIError, list_carriers

router = APIRouter(prefix="/admin/shipping/superai", tags=["Admin SuperAI"])


@router.get("/carriers")
async def admin_superai_carriers(_: CurrentAdmin = Depends(admin_auth_required)):
    """Danh sách nhà vận chuyển từ SuperAI (id, name, code)."""
    try:
        rows = await list_carriers()
    except SuperAIError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    return {"carriers": rows}
