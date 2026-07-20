"""
UserService — business logic layer for internal staff users (admins).
"""
from config.enum.enum_user import UserRole, UserStatus
from core.baseservice import BaseService
from core.password import hash_password, verify_password
from core.jwt import create_access_token, create_refresh_token
from core.auth_cache import cache_token, cache_refresh_token, invalidate_token
from features.models import User
from features.user.user_repo import UserRepo
from features.user.user_schema import UserCreate, UserUpdate


class UserService(BaseService[User]):
    """Depends on UserRepo (injected via container)."""

    def __init__(self, repo: UserRepo):
        super().__init__(repo)
        self._repo: UserRepo = repo

    # ── Read ───────────────────────────────────────────────────────────────────

    async def get_by_email(self, email: str) -> User | None:
        return await self._repo.get_by_email(email)

    # ── Create ─────────────────────────────────────────────────────────────────

    async def create_user(self, data: UserCreate, raw_password: str) -> User:
        """Create a new user with a bcrypt-hashed password."""
        if await self._repo.exists_by_email(data.email):
            raise ValueError(f'Email "{data.email}" đã được đăng ký.')
        hashed = hash_password(raw_password)
        return await self._repo.create(
            email=str(data.email).strip().lower() if data.email else data.email,
            full_name=data.full_name,
            role=data.role,
            status=UserStatus.ACTIVE,
            hashed_password=hashed,
        )

    async def update_user(self, id: str, data: UserUpdate) -> User | None:
        payload = data.model_dump(exclude_unset=True, exclude={"password"})
        # Password updates use update_user_password only (controller)
        if not payload:
            return await self._repo.get_by_id(id)
        return await self._repo.update(id, **payload)

    async def update_user_password(self, id: str, raw_password: str) -> User | None:
        """Update only the password field."""
        hashed = hash_password(raw_password)
        return await self._repo.update(id, hashed_password=hashed)

    # ── Auth ───────────────────────────────────────────────────────────────────

    async def authenticate(self, email: str, raw_password: str) -> User | None:
        """Verify email + bcrypt password. Returns the User if valid, None otherwise."""
        user = await self._repo.get_by_email(email)
        if user is None:
            return None
        if not verify_password(raw_password, user.hashed_password):
            return None
        # Check user is active
        status_val = user.status.value if hasattr(user.status, "value") else user.status
        if status_val != UserStatus.ACTIVE.value:
            return None
        return user

    async def login(self, email: str, raw_password: str) -> tuple[User, str, str] | None:
        """
        Authenticate and return (user, access_token, refresh_token) if valid.
        On success, caches both tokens in Redis.
        """
        user = await self.authenticate(email, raw_password)
        if user is None:
            return None
        access_token = create_access_token(user.id)
        refresh_token = create_refresh_token(user.id)
        await cache_token(user.id, access_token)
        await cache_refresh_token(user.id, refresh_token)
        return user, access_token, refresh_token

    async def refresh(self, user_id: str, refresh_token: str) -> tuple[str, str] | None:
        """
        Rotate an access token using a valid refresh token.
        Returns (new_access_token, new_refresh_token) or None if invalid.
        """
        from core.auth_cache import is_refresh_token_valid
        if not await is_refresh_token_valid(user_id, refresh_token):
            return None
        new_access = create_access_token(user_id)
        new_refresh = create_refresh_token(user_id)
        await cache_token(user_id, new_access)
        await cache_refresh_token(user_id, new_refresh)
        return new_access, new_refresh

    async def logout(self, user_id: str) -> None:
        """Invalidate all cached tokens for the given user (logout)."""
        await invalidate_token(user_id)

    # ── Admin user management ─────────────────────────────────────────────────

    async def deactivate_user(self, id: str) -> User | None:
        """Soft-deactivate a user by setting status=INACTIVE."""
        return await self._repo.update(id, status=UserStatus.INACTIVE)

    async def get_filtered(
        self,
        search: str | None = None,
        role: str | None = None,
        status: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[User], int]:
        return await self._repo.get_filtered(
            search=search, role=role, status=status, skip=skip, limit=limit
        )
