"""
CustomerController — thin layer between router and service.
"""
from fastapi import HTTPException, status

from core.basecontroller import BaseController
from core.auth import CurrentCustomer
from features.customer.customer_schema import (
    CustomerCreate,
    CustomerCreateResponse,
    CustomerResponse,
    CustomerUpdate,
    CustomerDetailResponse,
    LoginRequest,
    LoginResponse,
    MeResponse,
    MeUpdate,
    LogoutResponse,
    GoogleOAuthRequest,
    GoogleOAuthResponse,
)
from features.customer.customer_service import CustomerService


class CustomerController(BaseController[CustomerService]):
    """Exposes customer-related operations to the router."""

    def __init__(self, service: CustomerService):
        super().__init__(service)
        self._svc: CustomerService = service

    # ── Auth ───────────────────────────────────────────────────────────────────

    async def register(self, data: CustomerCreate) -> CustomerCreateResponse:
        try:
            customer = await self._svc.create_customer(data, raw_password=data.password)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        return CustomerCreateResponse.model_validate(customer)

    async def login(self, credentials: LoginRequest) -> LoginResponse:
        result = await self._svc.login(credentials.phone, credentials.password)
        if result is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Số điện thoại hoặc mật khẩu không đúng",
            )
        customer, access_token, refresh_token = result
        return LoginResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            user=CustomerResponse.model_validate(customer),
        )

    async def logout(self, current: CurrentCustomer) -> LogoutResponse:
        await self._svc.logout(current.user_id)
        return LogoutResponse()

    async def me(self, current: CurrentCustomer) -> MeResponse:
        """Return the authenticated customer's own profile."""
        return MeResponse.model_validate(current.customer)

    async def update_me(self, current: CurrentCustomer, data: MeUpdate) -> MeResponse:
        """Update own profile (address, phone, etc.)."""
        update_data = CustomerUpdate(
            full_name=data.full_name,
            phone=data.phone,
            email=data.email,
            address=data.street,
            province=data.province,
            district=data.district,
            ward=data.ward,
        )
        try:
            customer = await self._svc.update_customer(current.user_id, update_data)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not customer:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy khách hàng")
        return MeResponse.model_validate(customer)

    async def google_oauth(self, data: GoogleOAuthRequest) -> GoogleOAuthResponse:
        """
        Exchange a Google authorization code for TongStore JWT tokens.

        Flow:
          1. Exchange `code` with Google's token endpoint → get id_token
          2. Decode id_token (no signature verification needed — Google signed it)
          3. Extract { sub: google_id, email, name }
          4. authenticate_google(google_id, email, name) → find or create customer
          5. Return TongStore JWT tokens

        Raises HTTPException on failure.
        """
        from features.customer.customer_schema import CustomerResponse
        google_user = await self._svc.exchange_google_code(data.code, data.redirect_uri)
        customer, is_new = await self._svc.authenticate_google(
            google_id=google_user["sub"],
            email=google_user["email"],
            full_name=google_user.get("name", "Người dùng Google"),
        )
        from config.config import settings
        from core.jwt import create_access_token, create_refresh_token
        from core.auth_cache import cache_token, cache_refresh_token
        access_token = create_access_token(customer.id)
        refresh_token = create_refresh_token(
            customer.id, expires_days=settings.JWT_CUSTOMER_REFRESH_TOKEN_EXPIRE_DAYS
        )
        await cache_token(customer.id, access_token)
        await cache_refresh_token(
            customer.id,
            refresh_token,
            ttl_seconds=settings.JWT_CUSTOMER_REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        )
        return GoogleOAuthResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            user=CustomerResponse.model_validate(customer),
            is_new_user=is_new,
        )

    # ── Read ───────────────────────────────────────────────────────────────────

    async def get_customer(self, id: str) -> CustomerResponse:
        customer = await self._svc.get_by_id(id)
        if not customer:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy khách hàng")
        return CustomerResponse.model_validate(customer)

    async def list_customers(self, skip: int = 0, limit: int = 100) -> list[CustomerResponse]:
        customers = await self._svc.get_all(skip=skip, limit=limit)
        return [CustomerResponse.model_validate(c) for c in customers]

    # ── Update ─────────────────────────────────────────────────────────────────

    async def update_customer(self, id: str, data: CustomerUpdate) -> CustomerResponse:
        try:
            customer = await self._svc.update_customer(id, data)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not customer:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy khách hàng")
        return CustomerResponse.model_validate(customer)

    # ── Admin create ──────────────────────────────────────────────────────────

    async def admin_create_customer(self, data: CustomerCreate) -> CustomerCreateResponse:
        """Admin creates a customer account with a raw password."""
        try:
            customer = await self._svc.create_customer(data, raw_password=data.password)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        return CustomerCreateResponse.model_validate(customer)

    # ── Admin update ───────────────────────────────────────────────────────────

    async def admin_update_customer(self, id: str, data: CustomerUpdate) -> CustomerResponse:
        """Admin update customer info (name, phone, address, status) — ADMIN or USER."""
        try:
            customer = await self._svc.update_customer(id, data)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not customer:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy khách hàng")
        return CustomerResponse.model_validate(customer)

    async def admin_list_customers(
        self,
        search: str | None = None,
        status: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> dict:
        """Paginated customer list for admin."""
        skip = (page - 1) * limit
        customers, total = await self._svc.get_filtered(
            search=search, status=status, skip=skip, limit=limit
        )
        return {
            "data": [CustomerResponse.model_validate(c) for c in customers],
            "total": total,
            "page": page,
            "limit": limit,
        }

    async def admin_get_customer(self, id: str) -> dict:
        """Admin detail: customer + order count."""
        customer, order_count = await self._svc.get_with_order_summary(id)
        if not customer:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy khách hàng")
        base = CustomerResponse.model_validate(customer).model_dump()
        base["order_count"] = order_count
        customer_data = CustomerDetailResponse.model_validate(base)
        return {"data": customer_data}

    async def admin_delete_customer(self, id: str) -> None:
        """Hard-delete when no orders; otherwise 409."""
        has_orders = await self._svc.has_orders(id)
        if has_orders:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Không thể xóa khách hàng vì họ đã có đơn hàng",
            )
        deleted = await self._svc.delete(id)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy khách hàng")
