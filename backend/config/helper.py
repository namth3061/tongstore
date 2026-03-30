"""
Shared helper utilities — single file for all reusable pure functions.
NO external I/O (DB, network, Redis) in this file.
If a helper needs those, it belongs in core/ or features/*/ as appropriate.
"""


def slugify_vietnamese(text: str) -> str:
    """Chuyển chuỗi (có dấu tiếng Việt) thành slug URL an toàn."""
    from slugify import slugify as _slugify

    return _slugify(text, lowercase=True, separator="-")


def normalize_vn_phone(raw: str) -> str:
    """
    Chuẩn hóa số điện thoại VN (0xxxxxxxxx).
    Chấp nhận +84, 84 đầu số, bỏ khoảng trắng và dấu.
    """
    s = (raw or "").strip()
    digits = "".join(c for c in s if c.isdigit())
    if not digits:
        return ""
    if digits.startswith("84") and len(digits) >= 10:
        digits = "0" + digits[2:]
    elif digits.startswith("0"):
        pass
    elif len(digits) == 9:
        digits = "0" + digits
    return digits
