"""Repo cho SuperaiOrder — upsert theo superai_code + list phân trang."""
from sqlalchemy import delete as sql_delete
from sqlalchemy import func, nullslast, select

from core.baserepo import BaseRepo
from features.models import Order, SuperaiOrder


class SuperaiOrderRepo(BaseRepo[SuperaiOrder]):
    def __init__(self, session):
        super().__init__(session, SuperaiOrder)

    async def get_by_superai_code(self, code: str) -> SuperaiOrder | None:
        stmt = select(SuperaiOrder).where(SuperaiOrder.superai_code == code)
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_phone(self, phone_core: str) -> list[SuperaiOrder]:
        """Đơn SuperAI theo SĐT người nhận (khớp 9 số cuối), mới nhất trước."""
        stmt = (
            select(SuperaiOrder)
            .where(
                SuperaiOrder.deleted_at.is_(None),
                SuperaiOrder.receiver_phone.ilike(f"%{phone_core}"),
            )
            .order_by(SuperaiOrder.updated_at.desc())
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def codes_created_between(self, begin: str, end_exclusive: str) -> set[str]:
        """Tập superai_code có sa_created_at (chuỗi 'YYYY-MM-DD …') trong [begin, end_exclusive).

        So sánh chuỗi ISO là đủ vì định dạng cố định. Bỏ qua dòng thiếu sa_created_at
        (vd đơn vào qua webhook không kèm created_at) để không đối soát nhầm.
        """
        stmt = select(SuperaiOrder.superai_code).where(
            SuperaiOrder.deleted_at.is_(None),
            SuperaiOrder.sa_created_at.is_not(None),
            SuperaiOrder.sa_created_at >= begin,
            SuperaiOrder.sa_created_at < end_exclusive,
        )
        result = await self._session.execute(stmt)
        return {row[0] for row in result.all()}

    async def hard_delete_by_codes(self, codes: set[str]) -> int:
        """Xoá hẳn các dòng theo superai_code. Trả số dòng đã xoá."""
        if not codes:
            return 0
        stmt = sql_delete(SuperaiOrder).where(SuperaiOrder.superai_code.in_(list(codes)))
        result = await self._session.execute(stmt)
        return int(result.rowcount or 0)

    async def find_local_order(self, soc: str) -> Order | None:
        """Đơn nội bộ khớp soc (= orders.id)."""
        stmt = select(Order).where(Order.id == soc, Order.deleted_at.is_(None))
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def list_paginated(
        self, skip: int = 0, limit: int = 20, status: str | None = None, search: str | None = None
    ) -> tuple[list[SuperaiOrder], int]:
        base = select(SuperaiOrder).where(SuperaiOrder.deleted_at.is_(None))
        if status:
            base = base.where(SuperaiOrder.status == status)
        if search:
            like = f"%{search.strip()}%"
            base = base.where(
                SuperaiOrder.superai_code.ilike(like)
                | SuperaiOrder.shortcode.ilike(like)
                | SuperaiOrder.receiver_phone.ilike(like)
                | SuperaiOrder.receiver_name.ilike(like)
            )
        total = await self._session.scalar(select(func.count()).select_from(base.subquery()))
        # Mới nhất trước theo ngày tạo đơn trên SuperAI (sa_created_at), fallback created_at nội bộ.
        rows = (
            await self._session.execute(
                base.order_by(
                    nullslast(SuperaiOrder.sa_created_at.desc()),
                    SuperaiOrder.created_at.desc(),
                )
                .offset(skip)
                .limit(limit)
            )
        ).scalars().all()
        return list(rows), int(total or 0)
