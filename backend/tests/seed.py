"""
TongStore Database Seeder
=========================
Async script that populates the DB with realistic fake data.

Usage (from backend/):
    python seed.py

Admin credentials:  admin@mail.com / 123456
"""

import asyncio
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import text
from faker import Faker

# Fix Windows console Unicode output
import sys
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

from config import settings
from config.db import async_session, engine, Base
from config.enum.enum_user import UserRole, UserStatus
from config.enum.enum_product import OrderStatus

# Bypass broken passlib bcrypt detection by importing bcrypt directly
import bcrypt


def hash_password(raw: str) -> str:
    return bcrypt.hashpw(raw.encode(), bcrypt.gensalt()).decode()


def verify_password(raw: str, hashed: str) -> bool:
    return bcrypt.checkpw(raw.encode(), hashed.encode())

from features.models import (
    Category,
    Customer,
    Order,
    OrderItem,
    Product,
    ProductMedia,
    ProductUnit,
    Settings,
    Slide,
    StockAdjustment,
    Unit,
    User,
)

# ─── Helpers ──────────────────────────────────────────────────────────────────

fake = Faker("vi_VN")


def _id() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ─── Static seed data (from data.py) ─────────────────────────────────────────

CATEGORIES_DATA = [
    {"slug": "giay",      "name": "Giày",          "title": "Giày Dép Thời Trang"},
    {"slug": "tui",       "name": "Túi Xách & Balo","title": "Túi Xách & Balo"},
    {"slug": "phu-kien",  "name": "Phụ Kiện",       "title": "Phụ Kiện & Ví"},
]

PRODUCTS_DATA = [
    # Giày
    {"brand": "Nike",        "name": "Giày Sneaker Trắng Cổ Điển",   "category": "giay",      "price": 4500000, "cost": 2700000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png", "desc": "Giày Sneaker trắng cổ điển Nike mang đến phong cách năng động, thoải mái cả ngày dài."},
    {"brand": "Timberland",  "name": "Giày Boot Da Đen",               "category": "giay",      "price": 6200000, "cost": 3720000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png", "desc": "Giày boot da đen Timberland bền bỉ, phù hợp mọi địa hình."},
    {"brand": "Gucci",       "name": "Giày Loafer Da Nâu",             "category": "giay",      "price": 5500000, "cost": 3300000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png", "desc": "Giày loafer da nâu Gucci lịch lãm, sang trọng cho quý ông."},
    {"brand": "Jimmy Choo",  "name": "Giày Cao Gót Mũi Nhọn",         "category": "giay",      "price": 3500000, "cost": 2100000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png", "desc": "Giày cao gót mũi nhọn Jimmy Choo tôn vinh vẻ đẹp phái đẹp."},
    {"brand": "Clarks",      "name": "Giày Oxford Công Sở",            "category": "giay",      "price": 4800000, "cost": 2880000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png", "desc": "Giày Oxford Clarks thanh lịch, phù hợp phong cách công sở."},
    {"brand": "Adidas",      "name": "Giày Thể Thao Nam Năng Động",   "category": "giay",      "price": 3200000, "cost": 1920000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png", "desc": "Giày thể thao Adidas năng động, êm ái với công nghệ đệm tiên tiến."},
    {"brand": "Vans",        "name": "Giày Slip-on Nữ Tiện Lợi",       "category": "giay",      "price": 2800000, "cost": 1680000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png", "desc": "Giày slip-on Vans tiện lợi, dễ mang, phong cách streetwear."},
    {"brand": "Crocs",       "name": "Sandal Nữ Mùa Hè Cao Cấp",       "category": "giay",      "price": 1900000, "cost": 1140000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png", "desc": "Sandal Crocs thoáng mát, nhẹ nhàng cho mùa hè năng động."},
    {"brand": "Ecco",        "name": "Giày Lười Nam Nhập Khẩu",       "category": "giay",      "price": 2200000, "cost": 1320000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png", "desc": "Giày lười Ecco nhập khẩu chính hãng, thiết kế tối giản."},
    {"brand": "Dr. Martens", "name": "Boot Cổ Ngắn Thời Trang",         "category": "giay",      "price": 3100000, "cost": 1860000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png", "desc": "Boot Dr. Martens cổ ngắn thời trang, cá tính và mạnh mẽ."},
    {"brand": "Charles & Keith","name": "Giày Cao Gót 7cm",             "category": "giay",      "price": 1800000, "cost": 1080000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png", "desc": "Giày cao gót Charles & Keith 7cm thanh lịch cho phái đẹp."},
    {"brand": "Zara",         "name": "Sandal Bánh Mỳ Nữ",              "category": "giay",      "price": 1500000, "cost":  900000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png", "desc": "Sandal bánh mì Zara trendy, dễ phối đồ cho mùa hè."},
    # Túi xách
    {"brand": "Coach",       "name": "Túi Xách Da Màu Be",              "category": "tui",       "price": 7500000, "cost": 4500000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png", "desc": "Túi xách da Coach màu be sang trọng, phù hợp mọi dịp."},
    {"brand": "Michael Kors", "name": "Túi Tote Da Đen",                 "category": "tui",       "price": 8800000, "cost": 5280000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png", "desc": "Túi tote da đen Michael Kors thời trang, rộng rãi."},
    {"brand": "Fossil",       "name": "Túi Đeo Chéo Nâu",                "category": "tui",       "price": 6900000, "cost": 4140000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png", "desc": "Túi đeo chéo Fossil nâu da, phong cách vintage."},
    {"brand": "Samsonite",   "name": "Balo Da Nam Cổ Điển",             "category": "tui",       "price": 5900000, "cost": 3540000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png", "desc": "Balo da Samsonite cổ điển cho nam giới, bền bỉ và lịch lãm."},
    {"brand": "Pedro",       "name": "Túi Kẹp Nách Thời Trang",        "category": "tui",       "price": 3200000, "cost": 1920000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png", "desc": "Túi kẹp nách Pedro thời trang, tiện dụng cho phái nữ."},
    {"brand": "Aldo",        "name": "Balo Canvas Mini Nữ",             "category": "tui",       "price": 2500000, "cost": 1500000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png", "desc": "Balo canvas mini Aldo nữ tính, xinh xắn cho ngày thường."},
    {"brand": "Montblanc",   "name": "Cặp Da Nam Công Sở",              "category": "tui",       "price": 8200000, "cost": 4920000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png", "desc": "Cặp da Montblanc cao cấp cho quý ông công sở."},
    {"brand": "Herschel",    "name": "Túi Du Lịch Cỡ Lớn",              "category": "tui",       "price": 9500000, "cost": 5700000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png", "desc": "Túi du lịch Herschel cỡ lớn, thoải mái cho chuyến đi xa."},
    {"brand": "Tumi",        "name": "Túi Trống Du Lịch Nam",           "category": "tui",       "price": 4200000, "cost": 2520000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png", "desc": "Túi trống du lịch Tumi nam tính, không gian rộng rãi."},
    {"brand": "Kanken",      "name": "Balo Laptop Chống Nước",          "category": "tui",       "price": 1800000, "cost": 1080000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png", "desc": "Balo Kanken laptop chống nước, phong cách tối giản Thụy Điển."},
    {"brand": "Lyn",         "name": "Túi Xách Mini Dạo Phố",          "category": "tui",       "price": 2900000, "cost": 1740000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png", "desc": "Túi xách mini Lyn dạo phố, nhỏ gọn và thanh lịch."},
    {"brand": "Guess",       "name": "Túi Đeo Chéo Dáng Vuông",         "category": "tui",       "price": 3400000, "cost": 2040000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png", "desc": "Túi đeo chéo Guess dáng vuông hiện đại, cá tính."},
    # Phụ kiện
    {"brand": "Tommy Hilfiger","name": "Ví Da Bò Nam Cao Cấp",        "category": "phu-kien",   "price": 1200000, "cost":  720000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png", "desc": "Ví da bò Tommy Hilfiger cao cấp, sang trọng cho nam giới."},
    {"brand": "Dior",        "name": "Ví Cầm Tay Nữ Dự Tiệc",           "category": "phu-kien",   "price": 2100000, "cost": 1260000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png", "desc": "Ví cầm tay Dior nữ dự tiệc, lấp lánh và quý phái."},
    {"brand": "Calvin Klein","name": "Thắt Lưng Da Nam Thời Trang",    "category": "phu-kien",   "price": 1500000, "cost":  900000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png", "desc": "Thắt lưng da Calvin Klein nam thời trang, chất lượng cao."},
    {"brand": "Ray-Ban",     "name": "Kính Râm Phân Cực",              "category": "phu-kien",   "price": 3200000, "cost": 1920000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png", "desc": "Kính râm Ray-Ban phân cực bảo vệ mắt tối ưu, phong cách."},
    {"brand": "Tissot",      "name": "Đồng Hồ Nam Dây Da Đen",        "category": "phu-kien",   "price": 8500000, "cost": 5100000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png", "desc": "Đồng hồ Tissot nam dây da đen, Swiss made chính hãng."},
    {"brand": "Daniel Wellington","name": "Đồng Hồ Nữ Đính Đá",       "category": "phu-kien",   "price": 9200000, "cost": 5520000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png", "desc": "Đồng hồ DW nữ đính đá, tinh tế và thanh lịch."},
    {"brand": "Puma",        "name": "Mũ Lưỡi Trai Logo Nổi",           "category": "phu-kien",   "price":  800000, "cost":  480000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png", "desc": "Mũ lưỡi trai Puma logo nổi, năng động và thể thao."},
    {"brand": "Hermes",      "name": "Khăn Lụa Họa Tiết Cao Cấp",      "category": "phu-kien",   "price": 1100000, "cost":  660000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png", "desc": "Khăn lụa Hermes họa tiết cao cấp, nghệ thuật Pháp."},
    {"brand": "Pandora",     "name": "Dây Chuyền Bạc Ý",                "category": "phu-kien",   "price": 1250000, "cost":  750000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png", "desc": "Dây chuyền bạc Ý Pandora thanh lịch, tôn da."},
    {"brand": "Swarovski",   "name": "Vòng Tay Đính Đá",                "category": "phu-kien",   "price":  950000, "cost":  570000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png", "desc": "Vòng tay Swarovski đính đá lấp lánh, quà tặng hoàn hảo."},
    {"brand": "Oakley",      "name": "Mắt Kính Chống Tia UV",          "category": "phu-kien",   "price": 1850000, "cost": 1110000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png", "desc": "Mắt kính Oakley chống tia UV, công nghệ tiên tiến."},
    {"brand": "Burberry",    "name": "Găng Tay Da Cừu",                "category": "phu-kien",   "price": 2100000, "cost": 1260000, "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png", "desc": "Găng tay da cừu Burberry sang trọng, ấm áp cho mùa đông."},
]

UNITS_DATA = [
    {"name": "Cái", "type": "default"},
    {"name": "Đôi", "type": "default"},
    {"name": "Lốc", "type": "default"},
    {"name": "Hộp", "type": "default"},
    {"name": "Bộ", "type": "default"},
    {"name": "Chiếc", "type": "default"},
    {"name": "Cuộn", "type": "default"},
    {"name": "Lô",  "type": "default"},
]

SLIDES_DATA = [
    {
        "title": "Giày & Túi Xách\nCao Cấp",
        "subtitle": "Khám phá bộ sưu tập đồ da thủ công tinh tế và sang trọng của chúng tôi.",
        "cta": "Mua Ngay",
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/15017d2fa-2ff4-4a3a-bedd-c73ad9a15215.png",
        "sort_order": 1,
        "is_active": True,
    },
    {
        "title": "Giày Dép\nĐộc Quyền",
        "subtitle": "Bước đi đầy thanh lịch với bộ sưu tập giày da cao cấp.",
        "cta": "Xem Giày",
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/118639577-9ba7-4cdc-be05-f0507f469b09.png",
        "sort_order": 2,
        "is_active": True,
    },
    {
        "title": "Túi Xách\nThiết Kế",
        "subtitle": "Mang theo sự tinh tế cùng những mẫu túi xách tuyệt đẹp.",
        "cta": "Xem Túi Xách",
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1b2c296ee-c272-4086-8f14-8a61ad74c60d.png",
        "sort_order": 3,
        "is_active": True,
    },
]

SETTINGS_DATA = [
    {"key": "store_name",       "value": "TongStore",                        "description": "Tên cửa hàng hiển thị trên trang web",              "group": "general"},
    {"key": "store_phone",      "value": "0901234567",                       "description": "Số điện thoại liên hệ",                            "group": "general"},
    {"key": "store_email",      "value": "contact@tongstore.vn",            "description": "Email liên hệ",                                    "group": "general"},
    {"key": "store_address",    "value": "123 Nguyễn Trãi, Quận 1, TP.HCM", "description": "Địa chỉ cửa hàng",                                 "group": "general"},
    {"key": "shipping_fee",    "value": "30000",                             "description": "Phí vận chuyển mặc định (VND)",                    "group": "shipping"},
    {"key": "free_shipping_threshold", "value": "500000",                     "description": "Miễn phí vận chuyển cho đơn từ (VND)",             "group": "shipping"},
    {"key": "tax_percent",     "value": "10",                                "description": "Thuế VAT mặc định (%)",                           "group": "billing"},
]

# ─── Seed functions ────────────────────────────────────────────────────────────

async def seed_all():
    async with async_session() as sess:
        # Clear existing seed data (reverse dependency order)
        await sess.execute(text("DELETE FROM stock_adjustments"))
        await sess.execute(text("DELETE FROM order_items"))
        await sess.execute(text("DELETE FROM orders"))
        await sess.execute(text("DELETE FROM product_media"))
        await sess.execute(text("DELETE FROM product_units"))
        await sess.execute(text("DELETE FROM products"))
        await sess.execute(text("DELETE FROM categories"))
        await sess.execute(text("DELETE FROM units"))
        await sess.execute(text("DELETE FROM customers"))
        await sess.execute(text("DELETE FROM users"))
        await sess.execute(text("DELETE FROM slides"))
        await sess.execute(text("DELETE FROM settings"))
        await sess.flush()
        # 1. Users (admin first)
        admin_id = _id()
        admin = User(
            id=admin_id,
            email="admin@mail.com",
            hashed_password=hash_password("123456"),
            full_name="Quản Trị Viên",
            role=UserRole.ADMIN,
            status=UserStatus.ACTIVE,
            deleted_at=None,
            created_at=_utcnow(),
            updated_at=_utcnow(),
        )
        sess.add(admin)

        # Fake staff users
        for i in range(3):
            staff = User(
                id=_id(),
                email=f"staff{i+1}@mail.com",
                hashed_password=hash_password("123456"),
                full_name=fake.name(),
                role=UserRole.ADMIN,
                status=UserStatus.ACTIVE,
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(staff)

        # 2. Customers
        customer_ids = []
        for i in range(15):
            cid = _id()
            customer_ids.append(cid)
            cust = Customer(
                id=cid,
                email=f"customer{i+1}@mail.com",
                hashed_password=hash_password("123456"),
                full_name=fake.name(),
                phone=fake.phone_number()[:20],
                address=fake.address()[:500],
                role=UserRole.USER,
                status=UserStatus.ACTIVE,
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(cust)

        await sess.flush()

        # 3. Categories
        cat_map: dict[str, str] = {}  # slug -> id
        for cd in CATEGORIES_DATA:
            cid = _id()
            cat_map[cd["slug"]] = cid
            cat = Category(
                id=cid,
                name=cd["name"],
                slug=cd["slug"],
                title=cd["title"],
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(cat)

        # 4. Units
        unit_ids = []
        for ud in UNITS_DATA:
            uid_ = _id()
            unit_ids.append(uid_)
            unit = Unit(
                id=uid_,
                name=ud["name"],
                type=ud.get("type", "default"),
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(unit)

        await sess.flush()

        # 5. Products + ProductUnits + ProductMedia
        prod_map: dict[int, str] = {}  # idx -> id
        for idx, pd in enumerate(PRODUCTS_DATA):
            pid = _id()
            prod_map[idx] = pid
            stock = fake.random_int(min=5, max=200)
            discount = fake.random_element([0, 0, 0, 5, 10, 15])  # skew toward no discount
            prod = Product(
                id=pid,
                name=pd["name"],
                slug=f"{pd['brand'].lower().replace(' ', '-')}-{pd['name'].lower().replace(' ', '-')[:30]}",
                brand=pd["brand"],
                category_id=cat_map[pd["category"]],
                cost_price=pd["cost"],
                price=pd["price"],
                discount_percent=discount,
                image=pd["image"],
                description=pd["desc"],
                stock_quantity=stock,
                default_unit="Cái",
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(prod)

            # ProductMedia — add 1-2 extra images from existing URLs
            extra_images = [
                "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png",
                "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png",
                "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png",
                "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png",
                "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png",
            ]
            img_urls = [pd["image"]] + fake.random_choices(extra_images, length=fake.random_int(0, 2))
            for pos, url in enumerate(img_urls):
                media = ProductMedia(
                    id=_id(),
                    product_id=pid,
                    url=url,
                    type="image",
                    alt_text=pd["name"],
                    position=pos,
                    is_active=True,
                    created_at=_utcnow(),
                    updated_at=_utcnow(),
                )
                sess.add(media)

            # ProductUnit — single default unit holding full stock_quantity.
            # Business rule: SUM(quantity_per_unit) across all ProductUnits == stock_quantity.
            # With 1 unit, quantity_per_unit must equal the entire product stock.
            pu = ProductUnit(
                id=_id(),
                product_id=pid,
                unit_default_id=unit_ids[0],  # "Cái" (default unit type)
                unit_id=unit_ids[0],          # "Cái" as the only variant
                quantity_per_unit=stock,
                is_default=True,
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(pu)

            # Stock adjustments (import history)
            adj = StockAdjustment(
                id=_id(),
                product_id=pid,
                admin_id=admin_id,
                type="IMPORT",
                quantity_delta=stock,
                stock_before=0,
                stock_after=stock,
                note="Nhập kho ban đầu",
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(adj)

        # 6. Slides
        for sd in SLIDES_DATA:
            slide = Slide(
                id=_id(),
                image=sd["image"],
                title=sd["title"],
                subtitle=sd["subtitle"],
                cta=sd["cta"],
                is_active=sd["is_active"],
                sort_order=sd["sort_order"],
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(slide)

        # 7. Settings
        for sdict in SETTINGS_DATA:
            setting = Settings(
                id=_id(),
                key=sdict["key"],
                value=sdict["value"],
                description=sdict["description"],
                group=sdict["group"],
                is_active=True,
                created_at=_utcnow(),
                updated_at=_utcnow(),
            )
            sess.add(setting)

        # 8. Orders with OrderItems
        statuses = list(OrderStatus)
        for i in range(12):
            cid = fake.random_element(customer_ids)
            created = _utcnow() - timedelta(days=fake.random_int(1, 60))
            num_items = fake.random_int(1, 4)
            items_data = fake.random_choices(list(prod_map.values()), length=num_items)

            subtotal = 0
            order_items = []
            for prod_id in items_data:
                qty = fake.random_int(1, 3)
                price = fake.random_int(1, 10) * 500000
                subtotal += qty * price
                order_items.append((prod_id, qty, price))

            tax = round(subtotal * 0.1)
            total = subtotal + tax
            status = fake.random_element(statuses)

            order = Order(
                id=_id(),
                customer_id=cid,
                status=status,
                subtotal=subtotal,
                tax=tax,
                total=total,
                customer_name=fake.name(),
                customer_phone=fake.phone_number()[:20],
                customer_address=fake.address()[:500],
                created_at=created,
                updated_at=created,
            )
            sess.add(order)

            for prod_id, qty, price in order_items:
                oi = OrderItem(
                    id=_id(),
                    order_id=order.id,
                    product_id=prod_id,
                    unit_id=unit_ids[0],         # default "Cái" unit (NOT NULL constraint)
                    quantity=qty,
                    price_at_purchase=price,
                    created_at=created,
                    updated_at=created,
                )
                sess.add(oi)

        await sess.commit()

    print("\n✅ Seeding complete!")
    print("=" * 50)
    print("  Admin:   admin@mail.com  /  123456")
    print("  Staff:   staff1@mail.com  /  123456")
    print("  Customer: customer1@mail.com / 123456")
    print("=" * 50)


async def create_tables():
    """Create all tables (use after migrations, not needed if tables exist)."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("Tables created.")


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == "--create-tables":
        asyncio.run(create_tables())
    else:
        asyncio.run(seed_all())
