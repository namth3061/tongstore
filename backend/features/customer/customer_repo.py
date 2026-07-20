"""
Concrete CustomerRepository.
"""
from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession

from core.baserepo import BaseRepo
from features.models import Customer, Order


class CustomerRepo(BaseRepo[Customer]):
    """Inherits all generic CRUD; adds customer-specific queries."""

    def __init__(self, session: AsyncSession):
        super().__init__(session, Customer)

    async def get_by_email(self, email: str) -> Customer | None:
        if not email:
            return None
        # Case-insensitive: "Alice@x.com" and "alice@x.com" are the same mailbox,
        # so registration dedup and Google account-linking must not be fooled by case.
        stmt = select(Customer).where(func.lower(Customer.email) == email.strip().lower())
        result = await self._session.execute(stmt)
        return result.scalars().first()

    async def exists_by_email(self, email: str) -> bool:
        return await self.get_by_email(email) is not None

    async def get_by_google_id(self, google_id: str) -> Customer | None:
        stmt = select(Customer).where(Customer.google_id == google_id)
        result = await self._session.execute(stmt)
        return result.scalars().first()

    async def get_by_phone(self, phone: str) -> Customer | None:
        stmt = select(Customer).where(Customer.phone == phone)
        result = await self._session.execute(stmt)
        return result.scalars().first()

    async def exists_by_phone(self, phone: str) -> bool:
        return await self.get_by_phone(phone) is not None

    async def has_orders(self, customer_id: str) -> bool:
        stmt = select(func.count()).where(Order.customer_id == customer_id)
        result = await self._session.execute(stmt)
        return result.scalar() > 0

    async def delete(self, customer_id: str) -> bool:
        """Hard-delete a customer by id. Returns True if deleted."""
        obj = await self.get_by_id(customer_id)
        if obj is None:
            return False
        await self._session.delete(obj)
        await self._session.flush()
        return True

    async def get_with_order_count(self, customer_id: str) -> tuple[Customer | None, int]:
        """Load a customer and their total order count."""
        customer = await self.get_by_id(customer_id)
        if customer is None:
            return None, 0
        stmt = select(func.count()).where(Order.customer_id == customer_id)
        result = await self._session.execute(stmt)
        order_count = result.scalar() or 0
        return customer, order_count

    async def get_filtered(
        self,
        search: str | None = None,
        status: str | None = None,
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[list[Customer], int]:
        """Paginated + filtered list of customers."""
        stmt = select(Customer)
        count_stmt = select(func.count(Customer.id))

        if search:
            q = f"%{search.lower()}%"
            stmt = stmt.where(
                or_(
                    Customer.email.ilike(q),
                    Customer.full_name.ilike(q),
                    Customer.phone.ilike(q),
                )
            )
            count_stmt = count_stmt.where(
                or_(
                    Customer.email.ilike(q),
                    Customer.full_name.ilike(q),
                    Customer.phone.ilike(q),
                )
            )
        if status:
            stmt = stmt.where(Customer.status == status)
            count_stmt = count_stmt.where(Customer.status == status)

        stmt = stmt.order_by(Customer.created_at.desc()).offset(skip).limit(limit)

        count_result = await self._session.execute(count_stmt)
        total = count_result.scalar() or 0

        result = await self._session.execute(stmt)
        return list(result.scalars().all()), total
