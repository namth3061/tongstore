"""
Customer auth dependency — protects routes and injects the current customer.

Flow:
  1. Extract Bearer token from Authorization header
  2. Decode JWT → get customer_id
  3. Look up token in Redis (revocation check)
  4. Load customer from DB → return CurrentCustomer

Usage in routes:
  @router.get("/secret")
  async def secret(current: CurrentCustomer = Depends(auth_required)):
      ...
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from config.db import get_db
from core.jwt import decode_access_token
from core.auth_cache import is_token_valid
from features.models import Customer
from features.customer.customer_schema import CustomerResponse


# ── Security scheme ───────────────────────────────────────────────────────────

bearer_scheme = HTTPBearer(auto_error=False)  # auto_error=False → we handle 401 ourselves


# ── Request-scoped identity ───────────────────────────────────────────────────

class CurrentCustomer:
    """Holds the authenticated customer for the current request."""

    def __init__(self, customer: Customer):
        self.user_id: str = customer.id          # kept for backward compat with existing code
        self.email: str | None = customer.email
        self.phone: str = customer.phone
        self.full_name: str = customer.full_name
        self.role: str = customer.role.value if hasattr(customer.role, "value") else str(customer.role)
        self.customer: Customer = customer         # public accessor for controllers

    def to_response(self) -> CustomerResponse:
        return CustomerResponse.model_validate(self.customer)


# ── Dependency ───────────────────────────────────────────────────────────────

async def auth_required(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> CurrentCustomer:
    """
    FastAPI dependency that:
      • Rejects unauthenticated requests (401)
      • Validates the JWT signature
      • Confirms the token is still in Redis (not revoked)
      • Loads the customer from DB and returns a CurrentCustomer

    Attach the result to request.state so downstream code can reuse it:
      current: CurrentCustomer = Depends(auth_required)
    """
    # 1. Token must be present
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authorization header",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token: str = credentials.credentials

    # 2. Decode JWT — reject if invalid / expired
    customer_id: str | None = decode_access_token(token)
    if customer_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 3. Confirm token is still cached in Redis (not manually revoked)
    if not await is_token_valid(customer_id, token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 4. Load customer from DB by UUID (customers table)
    customer = await db.get(Customer, customer_id)

    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Customer not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Banning a customer must invalidate live tokens too, not just block new logins.
    _status = getattr(customer, "status", None)
    _status_val = _status.value if hasattr(_status, "value") else str(_status or "")
    if _status_val.lower() == "banned":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tài khoản đã bị khóa.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return CurrentCustomer(customer)
