"""
Seed dữ liệu mẫu: admin, category, sản phẩm (+ đơn vị/size), đơn hàng.

Chạy:
    cd backend && PYTHONPATH=. python seed_data.py

- Reference data (admin, category, unit, product) dùng get-or-create theo khoá duy nhất
  → chạy lại nhiều lần không trùng.
- Đơn hàng chỉ tạo khi CHƯA có đơn nào (tránh nhân bản khi chạy lại).
  Thêm cờ --force-orders để luôn tạo thêm đơn mẫu.
"""
import asyncio
import sys

# Windows consoles default to cp1252 and choke on Vietnamese output — force UTF-8.
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

from sqlalchemy import select, func

from config.db import async_session
from config.config import settings
from config.enum.enum_user import UserRole, UserStatus
from config.enum.enum_product import OrderStatus, OrderStage
from core.password import hash_password
from features.models import (
    User, Category, Unit, Product, ProductUnit, Order, OrderItem,
)

ADMIN_EMAIL = "admin@tongstore.com"
ADMIN_PASSWORD = "Admin@123"


async def get_or_create(session, model, defaults=None, **filters):
    res = await session.execute(select(model).filter_by(**filters))
    obj = res.scalar_one_or_none()
    if obj:
        return obj, False
    obj = model(**{**filters, **(defaults or {})})
    session.add(obj)
    await session.flush()
    return obj, True


# ── Danh mục ─────────────────────────────────────────────────────────────────
CATEGORIES = [
    {"slug": "giay",     "name": "Giày",      "title": "Giày thể thao & sneaker"},
    {"slug": "tui-xach", "name": "Túi xách",  "title": "Balo, túi & ví da"},
    {"slug": "phu-kien", "name": "Phụ kiện",  "title": "Mũ, găng tay & phụ kiện"},
    {"slug": "dong-ho",  "name": "Đồng hồ",   "title": "Đồng hồ thời trang"},
]

# ── Sản phẩm ─────────────────────────────────────────────────────────────────
# sizes: danh sách (tên_size, số_lượng) cho giày (unit type=custom).
# Nếu không có sizes → 1 đơn vị mặc định (Cái/Đôi), quantity = stock.
PRODUCTS = [
    {
        "slug": "giay-sneaker-jordan", "name": "Giày Sneaker Air Jordan 1",
        "brand": "Nike", "category": "giay", "base_unit": "Đôi",
        "cost_price": 2_400_000, "price": 3_500_000, "discount_percent": 10,
        "description": "Sneaker cổ điển, da thật, đế cao su bền bỉ.",
        "sizes": [("39", 5), ("40", 8), ("41", 6), ("42", 4)],
    },
    {
        "slug": "giay-adidas-ultraboost", "name": "Giày Chạy Bộ Adidas Ultraboost",
        "brand": "Adidas", "category": "giay", "base_unit": "Đôi",
        "cost_price": 3_000_000, "price": 4_200_000, "discount_percent": 15,
        "description": "Đệm Boost êm ái, phù hợp chạy bộ đường dài.",
        "sizes": [("40", 7), ("41", 9), ("42", 5), ("43", 3)],
    },
    {
        "slug": "balo-jordan", "name": "Balo Jordan Classic",
        "brand": "Jordan", "category": "tui-xach", "base_unit": "Cái",
        "cost_price": 700_000, "price": 1_200_000, "discount_percent": 0,
        "description": "Balo chống nước, ngăn laptop 15 inch.", "stock": 25,
    },
    {
        "slug": "tui-deo-cheo-da", "name": "Túi Đeo Chéo Da Cao Cấp",
        "brand": "LV", "category": "tui-xach", "base_unit": "Cái",
        "cost_price": 1_800_000, "price": 2_800_000, "discount_percent": 5,
        "description": "Da bò thật, khoá kim loại mạ vàng.", "stock": 12,
    },
    {
        "slug": "mu-luoi-trai-ny", "name": "Mũ Lưỡi Trai NY",
        "brand": "New Era", "category": "phu-kien", "base_unit": "Cái",
        "cost_price": 250_000, "price": 450_000, "discount_percent": 0,
        "description": "Mũ snapback thêu logo, vải cotton.", "stock": 40,
    },
    {
        "slug": "gang-tay-da-cuu", "name": "Găng Tay Da Cừu",
        "brand": "Local", "category": "phu-kien", "base_unit": "Cái",
        "cost_price": 200_000, "price": 350_000, "discount_percent": 0,
        "description": "Găng tay da cừu lót lông, giữ ấm mùa đông.", "stock": 30,
    },
    {
        "slug": "dong-ho-casio-mtp", "name": "Đồng Hồ Casio MTP",
        "brand": "Casio", "category": "dong-ho", "base_unit": "Cái",
        "cost_price": 1_100_000, "price": 1_800_000, "discount_percent": 8,
        "description": "Máy quartz, kính cứng, chống nước 50m.", "stock": 18,
    },
    {
        "slug": "vi-da-nam", "name": "Ví Da Nam Cầm Tay",
        "brand": "Local", "category": "tui-xach", "base_unit": "Cái",
        "cost_price": 350_000, "price": 600_000, "discount_percent": 0,
        "description": "Ví da thật, nhiều ngăn thẻ.", "stock": 50,
    },
]


async def seed_admin(session):
    admin, created = await get_or_create(
        session, User, email=ADMIN_EMAIL,
        defaults={
            "hashed_password": hash_password(ADMIN_PASSWORD),
            "full_name": "Quản trị viên",
            "role": UserRole.ADMIN,
            "status": UserStatus.ACTIVE,
        },
    )
    print(f"  admin: {ADMIN_EMAIL} ({'tạo mới' if created else 'đã có'})")
    return admin


async def seed_units(session):
    """Tạo các đơn vị dùng chung: Cái, Đôi (default) + size giày (custom)."""
    units = {}
    for name in ["Cái", "Đôi"]:
        u, _ = await get_or_create(session, Unit, name=name, defaults={"type": "default"})
        units[name] = u
    for size in ["38", "39", "40", "41", "42", "43", "44"]:
        u, _ = await get_or_create(session, Unit, name=size, defaults={"type": "custom"})
        units[size] = u
    return units


async def seed_categories(session):
    cats = {}
    created_n = 0
    for c in CATEGORIES:
        obj, created = await get_or_create(
            session, Category, slug=c["slug"],
            defaults={"name": c["name"], "title": c["title"]},
        )
        cats[c["slug"]] = obj
        created_n += int(created)
    print(f"  category: {len(cats)} ({created_n} tạo mới)")
    return cats


async def seed_products(session, cats, units):
    products = {}
    created_n = 0
    for p in PRODUCTS:
        existing = (await session.execute(
            select(Product).filter_by(slug=p["slug"])
        )).scalar_one_or_none()
        if existing:
            products[p["slug"]] = existing
            continue

        base_unit = units[p["base_unit"]]
        sizes = p.get("sizes")
        stock_total = sum(q for _, q in sizes) if sizes else p.get("stock", 0)

        product = Product(
            name=p["name"], slug=p["slug"], brand=p["brand"],
            category_id=cats[p["category"]].id,
            cost_price=p["cost_price"], price=p["price"],
            discount_percent=p["discount_percent"],
            image=f"https://picsum.photos/seed/{p['slug']}/600/600",
            description=p["description"],
            stock_quantity=stock_total,
            default_unit=p["base_unit"],
        )
        session.add(product)
        await session.flush()

        if sizes:
            for i, (size_name, qty) in enumerate(sizes):
                session.add(ProductUnit(
                    product_id=product.id,
                    unit_default_id=base_unit.id,
                    unit_id=units[size_name].id,
                    quantity_per_unit=qty,
                    is_default=(i == 0),
                ))
        else:
            session.add(ProductUnit(
                product_id=product.id,
                unit_default_id=base_unit.id,
                unit_id=base_unit.id,
                quantity_per_unit=stock_total,
                is_default=True,
            ))
        products[p["slug"]] = product
        created_n += 1

    await session.flush()
    print(f"  product: {len(products)} ({created_n} tạo mới)")
    return products


def _totals(items):
    subtotal = sum(it["price_at_purchase"] * it["quantity"] for it in items)
    tax = round(subtotal * settings.tax_percent / 100)
    return subtotal, tax, subtotal + tax


async def _first_unit(session, product):
    pu = (await session.execute(
        select(ProductUnit).filter_by(product_id=product.id).order_by(ProductUnit.is_default.desc())
    )).scalars().first()
    unit = (await session.execute(select(Unit).filter_by(id=pu.unit_id))).scalar_one()
    return pu, unit


async def seed_orders(session, products, force=False):
    count = (await session.execute(select(func.count(Order.id)))).scalar() or 0
    if count and not force:
        print(f"  order: đã có {count} đơn → bỏ qua (dùng --force-orders để thêm)")
        return

    # (khách, sđt, địa chỉ, status, order_stage, note, [(product_slug, qty)], superai?)
    specs = [
        ("Nguyễn Văn An", "0912409909", "12 Lê Lợi, Q1, TP.HCM",
         OrderStatus.SHIPPING, OrderStage.SIGNED_VN, "Đã ký kho VN ngày 18/07",
         [("balo-jordan", 1), ("mu-luoi-trai-ny", 1)], True),
        ("Trần Thị Bình", "0987654321", "45 Nguyễn Huệ, Q1, TP.HCM",
         OrderStatus.CONFIRMED, OrderStage.SHIPPING_TO_VN, "Hàng đang trên đường về",
         [("giay-sneaker-jordan", 1)], False),
        ("Lê Hoàng Cường", "0905123456", "78 Trần Phú, Đà Nẵng",
         OrderStatus.DELIVERED, OrderStage.DONE, None,
         [("dong-ho-casio-mtp", 1), ("vi-da-nam", 2)], True),
        ("Phạm Thu Dung", "0938222333", "9 Bà Triệu, Hà Nội",
         OrderStatus.PENDING, OrderStage.ORDERED, None,
         [("gang-tay-da-cuu", 3)], False),
        ("Võ Minh Đức", "0911777888", "23 Hai Bà Trưng, Huế",
         OrderStatus.CONFIRMED, OrderStage.ARRIVED_VN, "Đã về kho, chờ giao nội địa",
         [("giay-adidas-ultraboost", 1), ("tui-deo-cheo-da", 1)], False),
        ("Đặng Quốc Việt", "0977111222", "56 Cách Mạng Tháng 8, TP.HCM",
         OrderStatus.CANCELLED, OrderStage.ORDERED, "Khách huỷ",
         [("balo-jordan", 1)], False),
    ]

    created = 0
    for name, phone, addr, status_, stage, note, lines, superai in specs:
        items = []
        for slug, qty in lines:
            product = products[slug]
            pu, unit = await _first_unit(session, product)
            items.append({
                "product_id": product.id,
                "unit_id": pu.unit_id,
                "quantity": qty,
                "size": unit.name,
                "price_at_purchase": product.sell_price,
            })
        subtotal, tax, total = _totals(items)

        order = Order(
            status=status_,
            order_stage=stage.value,
            order_stage_note=note,
            subtotal=subtotal, tax=tax, total=total,
            customer_name=name, customer_phone=phone, customer_address=addr,
        )
        if superai:
            order.superai_carrier_code = "3"
            order.superai_carrier_name = "J&T Express"
            order.superai_superai_code = f"SAI{phone[-6:]}"
            order.superai_shortcode = f"SC{phone[-4:]}"
            order.superai_carrier_tracking = f"JT{phone[-8:]}VN"
        session.add(order)
        await session.flush()
        for it in items:
            session.add(OrderItem(order_id=order.id, **it))
        created += 1

    await session.flush()
    print(f"  order: {created} đơn mẫu (SĐT tra cứu: 0912409909 …)")


async def main():
    force_orders = "--force-orders" in sys.argv
    async with async_session() as session:
        print("Seeding…")
        await seed_admin(session)
        units = await seed_units(session)
        cats = await seed_categories(session)
        products = await seed_products(session, cats, units)
        await seed_orders(session, products, force=force_orders)
        await session.commit()
    print("Xong. Đăng nhập admin:", ADMIN_EMAIL, "/", ADMIN_PASSWORD)


if __name__ == "__main__":
    asyncio.run(main())
