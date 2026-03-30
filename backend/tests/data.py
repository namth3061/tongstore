# ─── Static product / category / slide data ───────────────────────────────

PRODUCTS = [
    # DANH MỤC: GIÀY
    {
        "id": 1, "brand": "Nike",
        "name": "Giày Sneaker Trắng Cổ Điển",
        "category": "giay", "price": 4500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png",
        "description": "Giày Sneaker trắng cổ điển Nike mang đến phong cách năng động, thoải mái cả ngày dài."
    },
    {
        "id": 2, "brand": "Timberland",
        "name": "Giày Boot Da Đen",
        "category": "giay", "price": 6200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png",
        "description": "Giày boot da đen Timberland bền bỉ, phù hợp mọi địa hình."
    },
    {
        "id": 3, "brand": "Gucci",
        "name": "Giày Loafer Da Nâu",
        "category": "giay", "price": 5500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png",
        "description": "Giày loafer da nâu Gucci lịch lãm, sang trọng cho quý ông."
    },
    {
        "id": 4, "brand": "Jimmy Choo",
        "name": "Giày Cao Gót Mũi Nhọn",
        "category": "giay", "price": 3500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png",
        "description": "Giày cao gót mũi nhọn Jimmy Choo tôn vinh vẻ đẹp phái đẹp."
    },
    {
        "id": 5, "brand": "Clarks",
        "name": "Giày Oxford Công Sở",
        "category": "giay", "price": 4800000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png",
        "description": "Giày Oxford Clarks thanh lịch, phù hợp phong cách công sở."
    },
    {
        "id": 6, "brand": "Adidas",
        "name": "Giày Thể Thao Nam Năng Động",
        "category": "giay", "price": 3200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png",
        "description": "Giày thể thao Adidas năng động, êm ái với công nghệ đệm tiên tiến."
    },
    {
        "id": 7, "brand": "Vans",
        "name": "Giày Slip-on Nữ Tiện Lợi",
        "category": "giay", "price": 2800000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png",
        "description": "Giày slip-on Vans tiện lợi, dễ mang, phong cách streetwear."
    },
    {
        "id": 8, "brand": "Crocs",
        "name": "Sandal Nữ Mùa Hè Cao Cấp",
        "category": "giay", "price": 1900000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png",
        "description": "Sandal Crocs thoáng mát, nhẹ nhàng cho mùa hè năng động."
    },
    {
        "id": 25, "brand": "Ecco",
        "name": "Giày Lười Nam Nhập Khẩu",
        "category": "giay", "price": 2200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png",
        "description": "Giày lười Ecco nhập khẩu chính hãng, thiết kế tối giản."
    },
    {
        "id": 26, "brand": "Dr. Martens",
        "name": "Boot Cổ Ngắn Thời Trang",
        "category": "giay", "price": 3100000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png",
        "description": "Boot Dr. Martens cổ ngắn thời trang, cá tính và mạnh mẽ."
    },
    {
        "id": 27, "brand": "Charles & Keith",
        "name": "Giày Cao Gót 7cm",
        "category": "giay", "price": 1800000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png",
        "description": "Giày cao gót Charles & Keith 7cm thanh lịch cho phái đẹp."
    },
    {
        "id": 28, "brand": "Zara",
        "name": "Sandal Bánh Mỳ Nữ",
        "category": "giay", "price": 1500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png",
        "description": "Sandal bánh mì Zara trendy, dễ phối đồ cho mùa hè."
    },

    # DANH MỤC: TÚI XÁCH & BALO
    {
        "id": 9, "brand": "Coach",
        "name": "Túi Xách Da Màu Be",
        "category": "tui", "price": 7500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png",
        "description": "Túi xách da Coach màu be sang trọng, phù hợp mọi dịp."
    },
    {
        "id": 10, "brand": "Michael Kors",
        "name": "Túi Tote Da Đen",
        "category": "tui", "price": 8800000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png",
        "description": "Túi tote da đen Michael Kors thời trang, rộng rãi."
    },
    {
        "id": 11, "brand": "Fossil",
        "name": "Túi Đeo Chéo Nâu",
        "category": "tui", "price": 6900000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png",
        "description": "Túi đeo chéo Fossil nâu da, phong cách vintage."
    },
    {
        "id": 12, "brand": "Samsonite",
        "name": "Balo Da Nam Cổ Điển",
        "category": "tui", "price": 5900000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png",
        "description": "Balo da Samsonite cổ điển cho nam giới, bền bỉ và lịch lãm."
    },
    {
        "id": 13, "brand": "Pedro",
        "name": "Túi Kẹp Nách Thời Trang",
        "category": "tui", "price": 3200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png",
        "description": "Túi kẹp nách Pedro thời trang, tiện dụng cho phái nữ."
    },
    {
        "id": 14, "brand": "Aldo",
        "name": "Balo Canvas Mini Nữ",
        "category": "tui", "price": 2500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png",
        "description": "Balo canvas mini Aldo nữ tính, xinh xắn cho ngày thường."
    },
    {
        "id": 15, "brand": "Montblanc",
        "name": "Cặp Da Nam Công Sở",
        "category": "tui", "price": 8200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png",
        "description": "Cặp da Montblanc cao cấp cho quý ông công sở."
    },
    {
        "id": 16, "brand": "Herschel",
        "name": "Túi Du Lịch Cỡ Lớn",
        "category": "tui", "price": 9500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png",
        "description": "Túi du lịch Herschel cỡ lớn, thoải mái cho chuyến đi xa."
    },
    {
        "id": 29, "brand": "Tumi",
        "name": "Túi Trống Du Lịch Nam",
        "category": "tui", "price": 4200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png",
        "description": "Túi trống du lịch Tumi nam tính, không gian rộng rãi."
    },
    {
        "id": 30, "brand": "Kanken",
        "name": "Balo Laptop Chống Nước",
        "category": "tui", "price": 1800000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png",
        "description": "Balo Kanken laptop chống nước, phong cách tối giản Thụy Điển."
    },
    {
        "id": 31, "brand": "Lyn",
        "name": "Túi Xách Mini Dạo Phố",
        "category": "tui", "price": 2900000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png",
        "description": "Túi xách mini Lyn dạo phố, nhỏ gọn và thanh lịch."
    },
    {
        "id": 32, "brand": "Guess",
        "name": "Túi Đeo Chéo Dáng Vuông",
        "category": "tui", "price": 3400000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png",
        "description": "Túi đeo chéo Guess dáng vuông hiện đại, cá tính."
    },

    # DANH MỤC: PHỤ KIỆN
    {
        "id": 17, "brand": "Tommy Hilfiger",
        "name": "Ví Da Bò Nam Cao Cấp",
        "category": "phu-kien", "price": 1200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png",
        "description": "Ví da bò Tommy Hilfiger cao cấp, sang trọng cho nam giới."
    },
    {
        "id": 18, "brand": "Dior",
        "name": "Ví Cầm Tay Nữ Dự Tiệc",
        "category": "phu-kien", "price": 2100000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png",
        "description": "Ví cầm tay Dior nữ dự tiệc, lấp lánh và quý phái."
    },
    {
        "id": 19, "brand": "Calvin Klein",
        "name": "Thắt Lưng Da Nam Thời Trang",
        "category": "phu-kien", "price": 1500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png",
        "description": "Thắt lưng da Calvin Klein nam thời trang, chất lượng cao."
    },
    {
        "id": 20, "brand": "Ray-Ban",
        "name": "Kính Râm Phân Cực",
        "category": "phu-kien", "price": 3200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png",
        "description": "Kính râm Ray-Ban phân cực bảo vệ mắt tối ưu, phong cách."
    },
    {
        "id": 21, "brand": "Tissot",
        "name": "Đồng Hồ Nam Dây Da Đen",
        "category": "phu-kien", "price": 8500000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1257c9c01-2124-4f38-bf39-b054ba526a52.png",
        "description": "Đồng hồ Tissot nam dây da đen, Swiss made chính hãng."
    },
    {
        "id": 22, "brand": "Daniel Wellington",
        "name": "Đồng Hồ Nữ Đính Đá",
        "category": "phu-kien", "price": 9200000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png",
        "description": "Đồng hồ DW nữ đính đá, tinh tế và thanh lịch."
    },
    {
        "id": 23, "brand": "Puma",
        "name": "Mũ Lưỡi Trai Logo Nổi",
        "category": "phu-kien", "price": 800000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1ff1bcd4b-6c4b-4f37-a13e-e033b1e12ca1.png",
        "description": "Mũ lưỡi trai Puma logo nổi, năng động và thể thao."
    },
    {
        "id": 24, "brand": "Hermes",
        "name": "Khăn Lụa Họa Tiết Cao Cấp",
        "category": "phu-kien", "price": 1100000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png",
        "description": "Khăn lụa Hermes họa tiết cao cấp, nghệ thuật Pháp."
    },
    {
        "id": 33, "brand": "Pandora",
        "name": "Dây Chuyền Bạc Ý",
        "category": "phu-kien", "price": 1250000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1aba7d144-4d8a-4fbe-a16f-9af9a3c4e846.png",
        "description": "Dây chuyền bạc Ý Pandora thanh lịch, tôn da."
    },
    {
        "id": 34, "brand": "Swarovski",
        "name": "Vòng Tay Đính Đá",
        "category": "phu-kien", "price": 950000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1469a1970-59f8-49b4-821d-a81ca7f15664.png",
        "description": "Vòng tay Swarovski đính đá lấp lánh, quà tặng hoàn hảo."
    },
    {
        "id": 35, "brand": "Oakley",
        "name": "Mắt Kính Chống Tia UV",
        "category": "phu-kien", "price": 1850000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1bd378afd-4ba0-4714-b2ad-4bf665c72e40.png",
        "description": "Mắt kính Oakley chống tia UV, công nghệ tiên tiến."
    },
    {
        "id": 36, "brand": "Burberry",
        "name": "Găng Tay Da Cừu",
        "category": "phu-kien", "price": 2100000,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/113b74b4d-6663-4e01-9c26-c82d1cbb9b45.png",
        "description": "Găng tay da cừu Burberry sang trọng, ấm áp cho mùa đông."
    },
]

CATEGORIES = [
    {"id": "giay",      "title": "Giày Dép Thời Trang"},
    {"id": "tui",       "title": "Túi Xách & Balo"},
    {"id": "phu-kien",  "title": "Phụ Kiện & Ví"},
]

SLIDES = [
    {
        "id": 1,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/15017d2fa-2ff4-4a3a-bedd-c73ad9a15215.png",
        "title": "Giày & Túi Xách\nCao Cấp",
        "subtitle": "Khám phá bộ sưu tập đồ da thủ công tinh tế và sang trọng của chúng tôi.",
        "cta": "Mua Ngay",
    },
    {
        "id": 2,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/118639577-9ba7-4cdc-be05-f0507f469b09.png",
        "title": "Giày Dép\nĐộc Quyền",
        "subtitle": "Bước đi đầy thanh lịch với bộ sưu tập giày da cao cấp.",
        "cta": "Xem Giày",
    },
    {
        "id": 3,
        "image": "https://image.qwenlm.ai/public_source/1711dcc0-1284-478c-ae2e-7ea0c2041d10/1b2c296ee-c272-4086-8f14-8a61ad74c60d.png",
        "title": "Túi Xách\nThiết Kế",
        "subtitle": "Mang theo sự tinh tế cùng những mẫu túi xách tuyệt đẹp.",
        "cta": "Xem Túi Xách",
    },
]
