"""
InventoryService — stock management business logic.
"""
from features.inventory.inventory_repo import InventoryRepo
from tasks.product_tasks import sync_stock


class InventoryService:
    def __init__(self, repo: InventoryRepo):
        self._repo = repo

    async def list_with_stock(
        self,
        low_stock: bool | None = None,
        category_id: str | None = None,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list, int]:
        return await self._repo.list_with_stock(
            low_stock=low_stock,
            category_id=category_id,
            search=search,
            skip=skip,
            limit=limit,
        )

    async def adjust_stock(
        self,
        product_id: str,
        adjustment_type: str,
        quantity: int,
        admin_id: str,
        unit_id: str | None = None,
        note: str | None = None,
    ) -> tuple[int, int] | None:
        """
        Apply a stock adjustment.
        EXPORT is floored at 0 (NEGATIVE_STOCK check).
        """
        applied_quantity = quantity
        if adjustment_type in ("IMPORT", "EXPORT") and not unit_id:
            raise ValueError("Vui lòng chọn đơn vị custom trước khi điều chỉnh kho.")
        if adjustment_type in ("IMPORT", "EXPORT") and unit_id:
            is_custom = await self._repo.is_custom_unit(product_id, unit_id)
            if not is_custom:
                raise ValueError("Chỉ được chọn đơn vị custom khi nhập/xuất kho.")

        # For EXPORT, check stock first
        if adjustment_type == "EXPORT":
            current = await self._repo.get_product_stock(product_id)
            if current is None:
                return None
            unit_quantity = await self._repo.get_product_unit_quantity(product_id, unit_id)
            if unit_quantity is None:
                raise ValueError("Không tìm thấy đơn vị của sản phẩm.")
            if unit_quantity < quantity:
                raise ValueError(
                    f"Tồn kho theo đơn vị không đủ: hiện tại={unit_quantity}, yêu cầu={quantity}"
                )

        current_stock = await self._repo.get_product_stock(product_id)
        if current_stock is None:
            return None

        if adjustment_type == "IMPORT":
            predicted_after = current_stock + applied_quantity
        elif adjustment_type == "EXPORT":
            predicted_after = max(0, current_stock - applied_quantity)
        elif adjustment_type == "CORRECTION":
            predicted_after = quantity
        else:
            raise ValueError(f"Unknown adjustment type: {adjustment_type}")

        try:
            sync_stock.delay(
                action="inventory_adjust",
                product_id=product_id,
                units=[{"unit_id": unit_id, "quantity": quantity}],
                adjustment_type=adjustment_type,
                admin_id=admin_id,
                note=note,
            )
        except Exception as exc:
            raise ValueError(f"Không thể đẩy tác vụ vào hàng đợi: {exc}")

        return current_stock, predicted_after

    async def get_adjustment_history(
        self,
        product_id: str,
        skip: int = 0,
        limit: int = 50,
    ) -> list:
        return await self._repo.get_adjustment_history(product_id, skip, limit)
