"""
OrderService — business logic layer.
Implements:
  - subtotal = Σ (price_at_purchase × quantity)
  - tax = subtotal × TAX_PERCENT / 100
  - total = subtotal + tax
  - Stock decrement on order placement
  - Stock restoration on cancellation
  - Valid status transitions only
"""
from config.enum.enum_product import OrderStatus
from config.config import settings
from core.baseservice import BaseService
from features.models import Order, OrderItem, Product
from features.order.order_repo import OrderRepo
from features.order.order_schema import OrderCreate, OrderShippingUpdate, OrderEditUpdate


# Valid status transitions graph
VALID_TRANSITIONS: dict[OrderStatus, set[OrderStatus]] = {
    OrderStatus.PENDING:   {OrderStatus.ORDERING, OrderStatus.CONFIRMED, OrderStatus.CANCELLED},
    OrderStatus.ORDERING:  {OrderStatus.CONFIRMED, OrderStatus.CANCELLED},
    OrderStatus.CONFIRMED: {OrderStatus.SHIPPING, OrderStatus.CANCELLED},
    OrderStatus.SHIPPING:  {OrderStatus.DELIVERED, OrderStatus.CANCELLED},
    OrderStatus.DELIVERED: set(),
    OrderStatus.CANCELLED: set(),
}


class OrderService(BaseService[Order]):
    """Depends on OrderRepo (injected via container)."""

    def __init__(self, repo: OrderRepo):
        super().__init__(repo)
        self._repo: OrderRepo = repo

    def _compute_totals(self, items: list[dict]) -> tuple[int, int, int]:
        """Compute subtotal, tax, total from a list of order items."""
        subtotal = sum(item["price_at_purchase"] * item["quantity"] for item in items)
        tax = round(subtotal * settings.tax_percent / 100)
        total = subtotal + tax
        return subtotal, tax, total

    async def create_order(
        self,
        data: OrderCreate,
        items_payload: list[dict],
        customer_id: str | None = None,
    ) -> Order:
        """
        Create order with computed subtotal, tax, total.
        Decrements stock for each item.
        Returns the order with items eagerly loaded.
        """
        subtotal, tax, total = self._compute_totals(items_payload)
        order = await self._repo.create_order_with_items(
            items=items_payload,
            subtotal=subtotal,
            tax=tax,
            total=total,
            customer_name=data.customer_name,
            customer_phone=data.customer_phone,
            customer_address=data.customer_address,
            customer_id=customer_id,
            status=OrderStatus.CONFIRMED,
        )
        # NOTE: stock is managed exclusively via Celery task (order_create action).
        # The Celery task updates both Product.stock_quantity and ProductUnit.quantity_per_unit.
        # Do NOT call repo.increment/decrement_stock here — that would conflict with the queue.
        order = await self._repo.get_with_items(order.id)
        return order

    async def get_order(self, id: str) -> Order | None:
        return await self._repo.get_with_items(id)

    async def patch_order_fields(self, id: str, **kwargs) -> Order | None:
        """Partial update on Order (e.g. SuperAI sync columns)."""
        return await self._repo.update(id, **kwargs)

    async def list_orders(self, skip: int = 0, limit: int = 100) -> list[Order]:
        return await self._repo.get_all_with_items(skip, limit)

    async def list_user_orders(self, customer_id: str, skip: int = 0, limit: int = 50) -> list[Order]:
        return await self._repo.get_by_customer(customer_id, skip, limit)

    async def update_status(self, id: str, new_status: OrderStatus) -> Order | None:
        """
        Update order status with transition validation.
        Cancelled → restore stock.
        """
        order = await self._repo.get_with_items(id)
        if not order:
            return None
        current_status = OrderStatus(order.status.value if hasattr(order.status, "value") else order.status)
        if new_status not in VALID_TRANSITIONS.get(current_status, set()):
            raise ValueError(
                f"Invalid status transition: {current_status.value} → {new_status.value}"
            )
        return await self._repo.update_status(id, new_status)

    async def update_shipping(self, id: str, data: OrderShippingUpdate) -> Order | None:
        """Update shipping fields on an order (not DELIVERED)."""
        order = await self._repo.get_with_items(id)
        if not order:
            return None
        current_status = OrderStatus(order.status.value if hasattr(order.status, "value") else order.status)
        if current_status == OrderStatus.DELIVERED:
            raise ValueError("Cannot edit a delivered order")
        payload = data.model_dump(exclude_unset=True)
        if not payload:
            return order
        return await self._repo.update_shipping(id, **payload)

    async def admin_list_orders(
        self,
        skip: int = 0,
        limit: int = 20,
        status_filter: str | None = None,
        customer_id: str | None = None,
        from_date: str | None = None,
        to_date: str | None = None,
        search: str | None = None,
    ) -> tuple[list[Order], int]:
        return await self._repo.admin_list_orders(
            skip=skip,
            limit=limit,
            status_filter=status_filter,
            customer_id=customer_id,
            from_date=from_date,
            to_date=to_date,
            search=search,
        )

    # Statuses that may NOT be deleted
    _UNDELETABLE: frozenset[OrderStatus] = frozenset({
        OrderStatus.SHIPPING,
        OrderStatus.DELIVERED,
    })

    # Statuses that may NOT be edited
    _UNEDITABLE: frozenset[OrderStatus] = frozenset({
        OrderStatus.SHIPPING,
        OrderStatus.DELIVERED,
    })

    async def delete(self, id: str) -> bool:
        """
        Soft-delete an order (admin only).

        Raises ValueError if the order is already SHIPPING or DELIVERED.
        """
        order = await self._repo.get_with_items(id)
        if not order:
            return False
        current = OrderStatus(
            order.status.value if hasattr(order.status, "value") else order.status
        )
        if current in self._UNDELETABLE:
            label = {
                OrderStatus.SHIPPING: "đang giao",
                OrderStatus.DELIVERED: "đã giao",
            }[current]
            raise ValueError(f"Đơn hàng {label} không được phép xóa.")
        return await self._repo.delete(id)

    async def edit_order(
        self,
        id: str,
        data: OrderEditUpdate,
        items_payload: list[dict] | None = None,
    ) -> Order | None:
        """
        Edit shipping info and/or replace order items.

        Raises ValueError if the order is SHIPPING or DELIVERED.
        If items are replaced: restores old stock, decrements new stock,
        and recomputes subtotal / tax / total.
        """
        order = await self._repo.get_with_items(id)
        if not order:
            return None
        current = OrderStatus(
            order.status.value if hasattr(order.status, "value") else order.status
        )
        if current in self._UNEDITABLE:
            label = {
                OrderStatus.SHIPPING: "đang giao",
                OrderStatus.DELIVERED: "đã giao",
            }[current]
            raise ValueError(f"Đơn hàng {label} không được phép sửa.")

        payload = data.model_dump(exclude_unset=True, exclude={"items"})
        # Split into shipping fields (update_shipping) and financial fields (update)
        shipping_fields = {
            k: v for k, v in payload.items()
            if k in ("customer_name", "customer_phone", "customer_address")
        }
        financial_fields = {
            k: v for k, v in payload.items()
            if k in ("subtotal", "tax", "total")
        }

        # Replace items?
        if items_payload is not None:
            # Replace items in DB
            await self._repo.replace_items(id, items_payload)
            # Recompute totals
            subtotal, tax, total = self._compute_totals(items_payload)
            financial_fields.update(subtotal=subtotal, tax=tax, total=total)
            # NOTE: stock is managed exclusively via Celery task (order_edit action).
            # The controller already enqueues the queue. Do NOT call
            # repo.increment/decrement_stock here — that would conflict with the queue.

        if shipping_fields:
            await self._repo.update_shipping(id, **shipping_fields)
        if financial_fields:
            await self._repo.update(id, **financial_fields)

        return await self._repo.get_with_items(id)
