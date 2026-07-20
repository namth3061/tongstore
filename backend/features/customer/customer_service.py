"""
CustomerService — business logic layer.
Mirrors UserService but scoped to the customer feature.
"""
from config.config import settings
from config.helper import normalize_vn_phone
from core.baseservice import BaseService
from core.password import hash_password, verify_password
from core.jwt import create_access_token, create_refresh_token
from core.auth_cache import cache_token, cache_refresh_token, invalidate_token, is_refresh_token_valid
from features.models import Customer
from features.customer.customer_repo import CustomerRepo
from features.customer.customer_schema import CustomerCreate, CustomerUpdate
from config.enum.enum_user import UserRole


class CustomerService(BaseService[Customer]):
    """Depends on CustomerRepo (injected via container)."""

    def __init__(self, repo: CustomerRepo):
        super().__init__(repo)
        self._repo: CustomerRepo = repo

    # ── Read ───────────────────────────────────────────────────────────────────

    async def get_by_email(self, email: str) -> Customer | None:
        return await self._repo.get_by_email(email)

    async def get_with_order_summary(self, id: str) -> tuple[Customer | None, int]:
        """Return (customer, total_order_count) for admin detail page."""
        return await self._repo.get_with_order_count(id)

    async def get_filtered(
        self,
        search: str | None = None,
        status: str | None = None,
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[list[Customer], int]:
        return await self._repo.get_filtered(search=search, status=status, skip=skip, limit=limit)

    # ── Create ─────────────────────────────────────────────────────────────────

    async def create_customer(self, data: CustomerCreate, raw_password: str) -> Customer:
        """Create a new customer with a bcrypt-hashed password."""
        phone = normalize_vn_phone(data.phone)
        if len(phone) < 9:
            raise ValueError("Số điện thoại không hợp lệ.")
        if await self._repo.exists_by_phone(phone):
            raise ValueError(f"Số điện thoại '{phone}' đã được đăng ký.")
        if data.email and await self._repo.exists_by_email(str(data.email)):
            raise ValueError(f"Email '{data.email}' đã được đăng ký.")
        hashed = hash_password(raw_password)
        return await self._repo.create(
            email=str(data.email).strip().lower() if data.email else None,
            full_name=data.full_name,
            phone=phone,
            address=data.address,
            role=data.role,
            hashed_password=hashed,
        )

    async def update_customer(self, id: str, data: CustomerUpdate) -> Customer | None:
        payload = data.model_dump(exclude_unset=True)
        if "phone" in payload and payload["phone"] is not None:
            payload["phone"] = normalize_vn_phone(payload["phone"])
            if len(payload["phone"]) < 9:
                raise ValueError("Số điện thoại không hợp lệ.")
            other = await self._repo.get_by_phone(payload["phone"])
            if other is not None and other.id != id:
                raise ValueError("Số điện thoại đã được sử dụng.")
        if "email" in payload and payload["email"] is not None:
            payload["email"] = str(payload["email"])
            other = await self._repo.get_by_email(payload["email"])
            if other is not None and other.id != id:
                raise ValueError(f"Email '{payload['email']}' đã được đăng ký.")
        if not payload:
            return await self._repo.get_by_id(id)
        return await self._repo.update(id, **payload)

    async def deactivate_customer(self, id: str) -> Customer | None:
        """Soft-deactivate a customer (set status=INACTIVE)."""
        return await self._repo.update(id, status="inactive")

    # ── Auth ───────────────────────────────────────────────────────────────────

    async def authenticate(self, phone: str, raw_password: str) -> Customer | None:
        """Verify phone + bcrypt password. Returns the Customer if valid, None otherwise."""
        key = normalize_vn_phone(phone)
        if len(key) < 9:
            return None
        customer = await self._repo.get_by_phone(key)
        if customer is None:
            return None
        if not verify_password(raw_password, customer.hashed_password):
            return None
        return customer

    async def login(self, phone: str, raw_password: str) -> tuple[Customer, str, str] | None:
        """
        Authenticate and return (customer, access_token, refresh_token) if valid.
        On success, caches both tokens in Redis.
        """
        customer = await self.authenticate(phone, raw_password)
        if customer is None:
            return None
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
        return customer, access_token, refresh_token

    async def refresh(self, customer_id: str, refresh_token: str) -> tuple[str, str] | None:
        """
        Rotate an access token using a valid refresh token.
        Returns (new_access_token, new_refresh_token) or None if invalid.
        """
        if not await is_refresh_token_valid(customer_id, refresh_token):
            return None
        new_access = create_access_token(customer_id)
        new_refresh = create_refresh_token(
            customer_id, expires_days=settings.JWT_CUSTOMER_REFRESH_TOKEN_EXPIRE_DAYS
        )
        await cache_token(customer_id, new_access)
        await cache_refresh_token(
            customer_id,
            new_refresh,
            ttl_seconds=settings.JWT_CUSTOMER_REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        )
        return new_access, new_refresh

    async def logout(self, customer_id: str) -> None:
        """Invalidate the cached tokens for the given customer (logout)."""
        await invalidate_token(customer_id)

    async def has_orders(self, customer_id: str) -> bool:
        """Return True if the customer has at least one order."""
        return await self._repo.has_orders(customer_id)

    async def delete(self, customer_id: str) -> bool:
        """Hard-delete a customer. Callers must check has_orders first."""
        return await self._repo.delete(customer_id)

    # ── Password Reset ─────────────────────────────────────────────────────────

    async def forgot_password(self, email: str) -> bool:
        """
        Look up a customer by email and enqueue a password-reset task.
        Returns True if a customer was found (email exists).
        Always returns True to prevent email enumeration.
        """
        from tasks.reset_password_task import send_reset_password_email
        customer = await self._repo.get_by_email(email)
        if customer is not None:
            # Enqueue Celery task — fire-and-forget; do not block the response.
            send_reset_password_email.delay(customer.id, email)
        return True

    async def reset_password(self, token: str, new_password: str) -> bool:
        """
        Verify the one-time UUID reset token stored in Redis and update the password.
        The token is consumed on use (one-time). Raises ValueError on failure.
        """
        from tasks.reset_password_task import verify_reset_token
        # token is a UUID stored in Redis — Redis TTL = expiry
        customer_id = await verify_reset_token(token)
        if customer_id is None:
            raise ValueError("Liên kết khôi phục không hợp lệ hoặc đã hết hạn.")
        customer = await self._repo.get_by_id(customer_id)
        if customer is None:
            raise ValueError("Tài khoản không tồn tại.")
        hashed = hash_password(new_password)
        await self._repo.update(customer_id, hashed_password=hashed)
        await invalidate_token(customer_id)   # force re-login
        return True

    # ── Google OAuth ─────────────────────────────────────────────────────────

    async def exchange_google_code(self, code: str, redirect_uri: str) -> dict:
        """
        Exchange a Google authorization code for user info dict:
          { sub, email, name, picture }
        Delegates to core.google_oauth.
        """
        from core.google_oauth import exchange_google_code as _exchange
        return await _exchange(code, redirect_uri)

    async def authenticate_google(self, google_id: str, email: str, full_name: str) -> tuple[Customer, bool]:
        """
        Find or create a customer by Google ID.

        Logic:
          1. If google_id matches → return (customer, False)
          2. If google_id not found but email matches → link google_id, return (customer, False)
          3. If neither found → create new customer, return (customer, True)

        Returns (customer, is_new_user).
        """
        # Step 1: direct Google ID lookup
        customer = await self._repo.get_by_google_id(google_id)
        if customer is not None:
            return customer, False

        # Step 2: link by email (account exists but hasn't been linked to Google yet)
        customer = await self._repo.get_by_email(email)
        if customer is not None:
            await self._repo.update(customer.id, google_id=google_id)
            # Reload to get updated object
            customer = await self._repo.get_by_id(customer.id)
            return customer, False

        # Step 3: create brand-new OAuth account
        customer = await self._repo.create(
            email=email.strip().lower() if email else None,
            full_name=full_name,
            phone=None,            # optional — user fills later if needed
            address=None,
            role=UserRole.USER,
            hashed_password=None, # OAuth — no password needed
            google_id=google_id,
        )
        return customer, True
