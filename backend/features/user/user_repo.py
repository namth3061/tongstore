"""
Concrete UserRepository.
"""
from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession

from core.baserepo import BaseRepo
from features.models import User


class UserRepo(BaseRepo[User]):
    """Inherits all generic CRUD; adds user-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, User)

    async def get_by_email(self, email: str) -> User | None:
        if not email:
            return None
        # Case-insensitive so login and dedup treat "Admin@x.com" == "admin@x.com".
        stmt = select(User).where(func.lower(User.email) == email.strip().lower())
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_email_with_password(self, email: str) -> User | None:
        """Fetch user including hashed_password (never expose in API)."""
        return await self.get_by_email(email)

    async def exists_by_email(self, email: str) -> bool:
        user = await self.get_by_email(email)
        return user is not None

    async def get_filtered(
        self,
        search: str | None = None,
        role: str | None = None,
        status: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[User], int]:
        """Paginated + filtered list of users."""
        stmt = select(User)
        count_stmt = select(func.count(User.id))

        if search:
            q = f"%{search.lower()}%"
            stmt = stmt.where(
                or_(User.email.ilike(q), User.full_name.ilike(q))
            )
            count_stmt = count_stmt.where(
                or_(User.email.ilike(q), User.full_name.ilike(q))
            )
        if role:
            stmt = stmt.where(User.role == role)
            count_stmt = count_stmt.where(User.role == role)
        if status:
            stmt = stmt.where(User.status == status)
            count_stmt = count_stmt.where(User.status == status)

        stmt = stmt.order_by(User.created_at.desc()).offset(skip).limit(limit)

        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0

        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total
