"""
Admin/staff auth dependency — protects /api/v1/admin routes.
Looks up the User (internal staff) by ID from the JWT subject.

Architecture:
  - Customers  → JWT sub = customer_id → auth_required → Customer model
  - Admin/Staff → JWT sub = user_id   → admin_auth_required → User model

Both use the same JWT token type="access"; they differ by which
dependency is used in the route.
"""
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from config.db import get_db
from core.jwt import decode_access_token
from core.auth_cache import is_token_valid
from features.models import User

# ── Security scheme ───────────────────────────────────────────────────────────

bearer_scheme = HTTPBearer(auto_error=False)


# ── Request-scoped identity ───────────────────────────────────────────────────

class CurrentAdmin:
    """
    Holds the authenticated admin/staff user for the current request.
    Used by all /api/v1/admin/* routes.
    """

    def __init__(self, user: User):
        self.user_id: str = user.id
        self.email: str = user.email
        self.full_name: str = user.full_name
        self.role: str = user.role.value if hasattr(user.role, "value") else str(user.role)
        self.status: str = user.status.value if hasattr(user.status, "value") else str(user.status)
        self.user: User = user

    def to_dict(self) -> dict:
        return {
            "id": self.user_id,
            "email": self.email,
            "full_name": self.full_name,
            "role": self.role,
            "status": self.status,
        }


# ── Dependency ────────────────────────────────────────────────────────────────

async def admin_auth_required(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> CurrentAdmin:
    """
    FastAPI dependency that:
      • Rejects unauthenticated requests (401)
      • Validates the JWT signature
      • Confirms the token is still in Redis (not revoked)
      • Loads the staff User from DB (not Customer!)
      • Returns a CurrentAdmin

    Use this on all /api/v1/admin/* routes.
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authorization header",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token: str = credentials.credentials

    # Decode JWT
    user_id: str | None = decode_access_token(token)
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check Redis revocation
    if not await is_token_valid(user_id, token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Load from users table (not customers!)
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin account not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Banning a staff account must invalidate live tokens, not just block new logins.
    _status_val = user.status.value if hasattr(user.status, "value") else str(user.status or "")
    if _status_val.lower() == "banned":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tài khoản đã bị khóa.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return CurrentAdmin(user)


# ── Role guard ───────────────────────────────────────────────────────────────

def admin_only(current: Annotated[CurrentAdmin, Depends(admin_auth_required)]) -> CurrentAdmin:
    """Raise 403 if the authenticated user is not role=ADMIN."""
    from config.enum.enum_user import UserRole
    # current.role is already a string ("admin"/"user") — direct comparison is safe
    if current.role.lower() != UserRole.ADMIN.value.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current
