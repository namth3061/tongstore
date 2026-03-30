"""
OrderController — thin layer between router and service.
"""
from fastapi import HTTPException, status

from config.enum.enum_product import OrderStatus
from core.basecontroller import BaseController
from features.order.order_schema import (
    OrderCreate,
    OrderEditUpdate,
    OrderResponse,
    OrderListResponse,
    OrderStatusUpdate,
    OrderShippingUpdate,
    OrderCustomerResponse,
)
from features.order.order_service import OrderService
from features.product.product_service import ProductService


class OrderController(BaseController[OrderService]):
    """Exposes order-related operations to the router."""

    def __init__(self, service: OrderService, product_svc: ProductService | None = None):
        super().__init__(service)
        self._svc: OrderService = service
        self._product_svc: ProductService | None = product_svc

    # ── Internal helpers ────────────────────────────────────────────────────────

    def _map_order(self, order) -> OrderResponse:
        """Map an Order ORM object → OrderResponse using from_attributes."""
        return OrderResponse.model_validate(order)

    def _map_order_simple(self, order) -> OrderResponse:
        """Alias for _map_order for consistency."""
        return self._map_order(order)

    # ── Customer ───────────────────────────────────────────────────────────────

    async def create_order(self, data: OrderCreate, customer_id: str | None = None) -> OrderResponse:
        """Place a new order with subtotal, tax, stock decrement."""
        items_payload = []
        for item in data.items:
            if not self._product_svc:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Dịch vụ sản phẩm hiện không khả dụng.",
                )
            product = await self._product_svc.get_by_id(item.product_id)
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Không tìm thấy sản phẩm (mã: {item.product_id}).",
                )

            pu = await self._product_svc._repo.get_product_unit_for_update(item.product_id, item.unit_id)
            if not pu:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Size/unit '{item.unit_id}' không tồn tại cho sản phẩm '{product.name}'.",
                )
            if pu.quantity_per_unit < item.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Sản phẩm '{product.name}' (size: {item.size or item.unit_id}) chỉ còn {pu.quantity_per_unit} trong kho, yêu cầu {item.quantity}.",
                )
            items_payload.append({
                "product_id": item.product_id,
                "quantity": item.quantity,
                "unit_id": item.unit_id,
                "size": item.size,
                "price_at_purchase": product.sell_price,
            })

        order = await self._svc.create_order(data, items_payload, customer_id)
        # Enqueue stock decrement for each product/unit (same flow as admin create).
        for item in items_payload:
            self._product_svc.enqueue_stock_adjust(
                product_id=item["product_id"],
                action="order_create",
                units=[{"unit_id": item["unit_id"], "quantity": -item["quantity"]}],
            )
        return self._map_order(order)

    async def get_order(self, id: str) -> OrderResponse:
        order = await self._svc.get_order(id)
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")
        return self._map_order(order)

    async def list_orders(self, skip: int = 0, limit: int = 100) -> OrderListResponse:
        orders = await self._svc.list_orders(skip, limit)
        return OrderListResponse(
            data=[self._map_order(o) for o in orders],
            total=len(orders),
            page=1,
            limit=limit,
        )

    async def update_status(self, id: str, new_status: OrderStatus) -> OrderResponse:
        try:
            order = await self._svc.update_status(id, new_status)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")
        return self._map_order(order)

    async def list_user_orders(self, user_id: str, skip: int = 0, limit: int = 50) -> OrderListResponse:
        """List all orders belonging to the authenticated customer."""
        orders = await self._svc.list_user_orders(user_id, skip, limit)
        return OrderListResponse(
            data=[self._map_order(o) for o in orders],
            total=len(orders),
            page=1,
            limit=limit,
        )

    async def get_user_order(self, user_id: str, order_id: str) -> OrderResponse:
        """Get one order if it belongs to the authenticated customer."""
        order = await self._svc.get_order(order_id)
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")
        if getattr(order, "customer_id", None) != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không có quyền truy cập.")
        return self._map_order(order)

    async def update_user_status(self, user_id: str, order_id: str, new_status: OrderStatus) -> OrderResponse:
        """Update status for own order only (customer-facing)."""
        order = await self._svc.get_order(order_id)
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")
        if getattr(order, "customer_id", None) != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không có quyền truy cập.")
        try:
            updated = await self._svc.update_status(order_id, new_status)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")
        return self._map_order(updated)

    # ── Admin ──────────────────────────────────────────────────────────────────

    async def admin_list_orders(
        self,
        skip: int = 0,
        limit: int = 20,
        status_filter: str | None = None,
        customer_id: str | None = None,
        from_date: str | None = None,
        to_date: str | None = None,
        search: str | None = None,
    ) -> OrderListResponse:
        orders, total = await self._svc.admin_list_orders(
            skip=skip,
            limit=limit,
            status_filter=status_filter,
            customer_id=customer_id,
            from_date=from_date,
            to_date=to_date,
            search=search,
        )
        return OrderListResponse(
            data=[self._map_order(o) for o in orders],
            total=total,
            page=(skip // limit) + 1 if limit else 1,
            limit=limit,
        )

    async def admin_get_order(self, id: str) -> OrderResponse:
        order = await self._svc.get_order(id)
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")
        return self._map_order(order)

    async def admin_update_status(self, id: str, new_status: OrderStatus) -> OrderResponse:
        """Admin status update with full transition validation."""
        # Load old order before update (needed for queue push on cancel)
        old_order = await self._svc.get_order(id)
        if not old_order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")

        try:
            order = await self._svc.update_status(id, new_status)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")

        # On cancellation: push restore stock queue for each product
        if (
            new_status == OrderStatus.CANCELLED
            and self._product_svc
            and old_order.items
        ):
            from collections import defaultdict
            by_product: dict[str, list[dict]] = defaultdict(list)
            for item in old_order.items:
                by_product[item.product_id].append({
                    "unit_id": item.unit_id,
                    "quantity": item.quantity,
                })
            for pid, units in by_product.items():
                self._product_svc.enqueue_stock_adjust(
                    product_id=pid,
                    action="order_delete",
                    units=units,
                )

        return self._map_order(order)

    async def admin_update_shipping(self, id: str, data: OrderShippingUpdate) -> OrderResponse:
        """Admin updates shipping info on an order."""
        try:
            order = await self._svc.update_shipping(id, data)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")
        return self._map_order(order)

    async def admin_delete_order(self, id: str) -> None:
        """Admin soft-deletes an order (blocked for SHIPPING/DELIVERED).

        Restores stock for each unit via queue before deletion.
        """
        # Load order items before delete so we can push stock restore tasks
        old_order = await self._svc.get_order(id)
        if not old_order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")

        # Push restore stock queue for each product/unit (positive delta = restore)
        if self._product_svc and old_order.items:
            from collections import defaultdict

            by_product: dict[str, list[dict]] = defaultdict(list)
            for item in old_order.items:
                by_product[item.product_id].append({
                    "unit_id": item.unit_id,
                    "quantity": item.quantity,
                })
            for pid, units in by_product.items():
                self._product_svc.enqueue_stock_adjust(
                    product_id=pid,
                    action="order_delete",
                    units=units,
                )

        try:
            deleted = await self._svc.delete(id)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")

    # ── Admin create / edit ────────────────────────────────────────────────────

    async def admin_create_order(self, data: OrderCreate) -> OrderResponse:
        """Admin creates a new order (manual entry). Validates unit stock before saving."""
        if not self._product_svc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Dịch vụ sản phẩm hiện không khả dụng.",
            )
        items_payload = []
        for item in data.items:
            product = await self._product_svc.get_by_id(item.product_id)
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Không tìm thấy sản phẩm (mã: {item.product_id}).",
                )
            pu = await self._product_svc._repo.get_product_unit_for_update(item.product_id, item.unit_id)
            if not pu:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Size/unit '{item.unit_id}' không tồn tại cho sản phẩm '{product.name}'.",
                )
            if pu.quantity_per_unit < item.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Sản phẩm '{product.name}' (size: {item.size or item.unit_id}) chỉ còn {pu.quantity_per_unit} trong kho, yêu cầu {item.quantity}.",
                )
            items_payload.append({
                "product_id": item.product_id,
                "quantity": item.quantity,
                "unit_id": item.unit_id,
                "size": item.size,
                "price_at_purchase": product.sell_price,
            })

        order = await self._svc.create_order(data, items_payload)
        # Enqueue stock decrement for each product/unit
        for item in items_payload:
            self._product_svc.enqueue_stock_adjust(
                product_id=item["product_id"],
                action="order_create",
                units=[{"unit_id": item["unit_id"], "quantity": -item["quantity"]}],
            )
        # Reload to ensure relationships (items, customer) are eagerly loaded
        order = await self._svc.get_order(order.id)
        return self._map_order(order)

    async def admin_edit_order(self, id: str, data: OrderEditUpdate) -> OrderResponse:
        """Edit shipping info and/or items. Blocked for SHIPPING/DELIVERED."""
        if not self._product_svc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Dịch vụ sản phẩm hiện không khả dụng.",
            )
        old_order = await self._svc.get_order(id)
        if not old_order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")

        items_payload = None
        if data.items is not None:
            items_payload = []
            for item in data.items:
                product = await self._product_svc.get_by_id(item.product_id)
                if not product:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Không tìm thấy sản phẩm (mã: {item.product_id}).",
                    )
                pu = await self._product_svc._repo.get_product_unit(item.product_id, item.unit_id)
                if not pu:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Size/unit '{item.unit_id}' không tồn tại cho sản phẩm '{product.name}'.",
                    )
                if pu.quantity_per_unit < item.quantity:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Sản phẩm '{product.name}' (size: {item.size or item.unit_id}) chỉ còn {pu.quantity_per_unit} trong kho, yêu cầu {item.quantity}.",
                    )
                items_payload.append({
                    "product_id": item.product_id,
                    "quantity": item.quantity,
                    "unit_id": item.unit_id,
                    "size": item.size,
                    "price_at_purchase": product.sell_price,
                })

        try:
            order = await self._svc.edit_order(id, data, items_payload)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn hàng.")

        # Enqueue stock adjustments: restore old items, decrement new items
        if items_payload is not None:
            # Group by product_id for the queue
            from collections import defaultdict
            restore_map: dict[str, list[dict]] = defaultdict(list)
            decrement_map: dict[str, list[dict]] = defaultdict(list)

            for old_item in old_order.items:
                restore_map[old_item.product_id].append({
                    "unit_id": old_item.unit_id,
                    "quantity": old_item.quantity,
                })
            for new_item in items_payload:
                decrement_map[new_item["product_id"]].append({
                    "unit_id": new_item["unit_id"],
                    "quantity": new_item["quantity"],
                })

            # Restore old items
            for pid, units in restore_map.items():
                self._product_svc.enqueue_stock_adjust(
                    product_id=pid,
                    action="order_edit",
                    units=[{"unit_id": u["unit_id"], "quantity": u["quantity"]} for u in units],
                )
            # Decrement new items
            for pid, units in decrement_map.items():
                self._product_svc.enqueue_stock_adjust(
                    product_id=pid,
                    action="order_edit",
                    units=[{"unit_id": u["unit_id"], "quantity": -u["quantity"]} for u in units],
                )

        return self._map_order(order)
