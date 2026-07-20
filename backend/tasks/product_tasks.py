"""
Shared Celery tasks for stock synchronization.
Handles product, order, and inventory stock adjustments.

type values:
  "product"     — sync total stock_quantity + per-unit quantity_per_unit (existing)
  "order_create" — decrement ProductUnit.quantity_per_unit for ordered items
  "order_edit"  — restore old items, then decrement new items
  "order_delete" — restore ProductUnit.quantity_per_unit for cancelled items
"""
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from celery_app import celery_app
from config import settings
from features.models import Product, ProductUnit, StockAdjustment


def _to_sync_db_url(url: str) -> str:
    if url.startswith("postgresql+asyncpg://"):
        return url.replace("postgresql+asyncpg://", "postgresql+psycopg2://", 1)
    return url


SYNC_DATABASE_URL = _to_sync_db_url(settings.DATABASE_URL)
sync_engine = create_engine(SYNC_DATABASE_URL, pool_pre_ping=True,  echo=False)
SyncSessionLocal = sessionmaker(bind=sync_engine, autocommit=False, autoflush=False)


@celery_app.task(name="stock.sync")
def sync_stock(
    action: str,
    product_id: str,
    units: list[dict],
    adjustment_type: str | None = None,
    admin_id: str | None = None,
    note: str | None = None,
) -> dict:
    """
    Unified stock sync task.

    units shape (for all actions):
        [
            {
                "unit_id": "uuid",
                "quantity": int,   # delta to apply (can be negative)
            }
        ]

    action="product":
        quantity = new absolute quantity_per_unit value.
        Syncs Product.stock_quantity and ProductUnit.quantity_per_unit.

    action="order_create":
        quantity = number of units ordered (decremented).

    action="order_edit":
        quantity = delta to apply (restore old = positive, new = negative).

    action="order_delete":
        quantity = number of units to restore (positive).

    action="restore":
        quantity = number of units to restore (positive).

    action="inventory_adjust":
        Use `adjustment_type` (IMPORT|EXPORT|CORRECTION), `admin_id`, `note`.
        `units` expects one item for IMPORT/EXPORT:
        [{"unit_id": "...", "quantity": <delta>}]
    """
    session = SyncSessionLocal()
    try:
        product = session.get(Product, product_id)
        if not product:
            return {"product_id": product_id, "status": "not_found"}

        if action == "inventory_adjust":
            if not admin_id:
                return {"product_id": product_id, "status": "missing_admin_id"}

            stock_before = int(product.stock_quantity or 0)
            adj_type = (adjustment_type or "").upper()
            qty = int((units or [{}])[0].get("quantity", 0) or 0)
            qty = max(1, qty)
            unit_id = (units or [{}])[0].get("unit_id")
            applied_quantity = qty

            product_units = session.execute(
                select(ProductUnit).where(ProductUnit.product_id == product_id)
            ).scalars().all()

            if adj_type == "IMPORT":
                if not unit_id:
                    return {"product_id": product_id, "status": "missing_unit_id", "adjustment_type": adj_type}
                pu = next((x for x in product_units if x.unit_id == unit_id), None)
                if not pu:
                    return {"product_id": product_id, "status": "unit_not_found", "adjustment_type": adj_type}
                pu.quantity_per_unit = max(0, int(pu.quantity_per_unit or 0) + qty)
                stock_after = sum(int(x.quantity_per_unit or 0) for x in product_units)
            elif adj_type == "EXPORT":
                if not unit_id:
                    return {"product_id": product_id, "status": "missing_unit_id", "adjustment_type": adj_type}
                pu = next((x for x in product_units if x.unit_id == unit_id), None)
                if not pu:
                    return {"product_id": product_id, "status": "unit_not_found", "adjustment_type": adj_type}
                current_unit_qty = int(pu.quantity_per_unit or 0)
                if current_unit_qty < qty:
                    return {
                        "product_id": product_id,
                        "status": "insufficient_unit_stock",
                        "adjustment_type": adj_type,
                        "current_unit_quantity": current_unit_qty,
                        "requested_quantity": qty,
                    }
                pu.quantity_per_unit = current_unit_qty - qty
                stock_after = sum(int(x.quantity_per_unit or 0) for x in product_units)
            elif adj_type == "CORRECTION":
                stock_after = qty
            else:
                return {"product_id": product_id, "status": "invalid_type", "adjustment_type": adj_type}

            if adj_type in ("IMPORT", "EXPORT"):
                meta = f"unit_id={unit_id};input_quantity={qty}"
                merged_note = f"{(note or '').strip()} | {meta}".strip(" |")
            else:
                merged_note = (note or "").strip() or None

            product.stock_quantity = stock_after
            session.add(
                StockAdjustment(
                    product_id=product_id,
                    admin_id=admin_id,
                    type=adj_type,
                    quantity_delta=applied_quantity,
                    stock_before=stock_before,
                    stock_after=stock_after,
                    note=merged_note,
                )
            )
            session.commit()
            return {
                "product_id": product_id,
                "action": action,
                "status": "synced",
                "adjustment_type": adj_type,
                "stock_before": stock_before,
                "stock_after": stock_after,
                "quantity_delta": applied_quantity,
            }

        updated_units = []

        for item in units:
            unit_id = item.get("unit_id")
            quantity = int(item.get("quantity", 0))
            if not unit_id:
                continue

            pu = session.execute(
                select(ProductUnit).where(
                    ProductUnit.product_id == product_id,
                    ProductUnit.unit_id == unit_id,
                )
            ).scalar_one_or_none()

            if not pu:
                continue

            if action == "product":
                # Set absolute quantity
                pu.quantity_per_unit = max(0, quantity)
            else:
                # Apply delta (positive = restore, negative = decrement)
                new_qty = max(0, (pu.quantity_per_unit or 0) + quantity)
                pu.quantity_per_unit = new_qty

            updated_units.append({"unit_id": unit_id, "quantity": pu.quantity_per_unit})

        # Recompute total stock_quantity from units
        if action == "product":
            product.stock_quantity = max(0, sum(item.get("quantity", 0) for item in units))
        else:
            # Order tasks (create/edit/delete) only carry the affected units, so
            # summing `updated_units` alone would drop every untouched unit and
            # corrupt the total for multi-unit products. Recompute from ALL of the
            # product's units in the DB — the same source of truth IMPORT/EXPORT use.
            all_units = session.execute(
                select(ProductUnit).where(ProductUnit.product_id == product_id)
            ).scalars().all()
            product.stock_quantity = sum(int(u.quantity_per_unit or 0) for u in all_units)

        session.commit()
        return {
            "product_id": product_id,
            "action": action,
            "status": "synced",
            "updated_units": updated_units,
            "stock_quantity": product.stock_quantity,
        }
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
