"""Business rules: shipping fee, stock checks and order totals.

The single source of truth for prices, stock and totals. Everything else
(prices, stock levels) is read from the database at order time.
"""
from __future__ import annotations

from dataclasses import dataclass

import re

SHIPPING_FEE = 30_000
FREE_SHIPPING_FROM = 500_000

PHONE_RE = re.compile(r"^0\d{9}$")
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

CATEGORIES = {"laptop", "dien-thoai", "may-tinh-bang", "phu-kien"}
GRADES = {"A", "B", "C", "Parts"}
NEEDS_BATTERY = {"laptop", "dien-thoai", "may-tinh-bang"}


@dataclass
class Line:
    product_id: str
    quantity: int
    unit_price: int


def shipping_fee(subtotal: int) -> int:
    """Free from 500.000 VND subtotal, otherwise 30.000 VND."""
    if subtotal >= FREE_SHIPPING_FROM:
        return 0
    return SHIPPING_FEE


def compute_totals(lines: list[Line]) -> tuple[int, int, int]:
    """Return (subtotal, shipping_fee, total) from priced lines."""
    subtotal = sum(line.unit_price * line.quantity for line in lines)
    fee = shipping_fee(subtotal)
    return subtotal, fee, subtotal + fee


class RuleError(Exception):
    """A business rule was violated; str(exc) is the user-facing message."""


def validate_items(requested: list[dict], stock_by_id: dict[str, dict]) -> list[Line]:
    """Validate cart items against stock and build priced lines.

    `requested`: [{product_id, quantity}] with quantity >= 1.
    `stock_by_id`: product_id -> {"name", "price", "stock"} fresh from the DB.
    Raises RuleError with a Vietnamese message on any violation.
    """
    if not requested:
        raise RuleError("Giỏ hàng đang trống.")

    merged: dict[str, int] = {}
    for item in requested:
        pid = item.get("product_id")
        qty = item.get("quantity")
        if not isinstance(pid, str) or not pid:
            raise RuleError("Thiết bị trong giỏ hàng không hợp lệ.")
        if not isinstance(qty, int) or qty < 1:
            raise RuleError("Số lượng phải lớn hơn 0.")
        merged[pid] = merged.get(pid, 0) + qty

    lines: list[Line] = []
    for pid, qty in merged.items():
        product = stock_by_id.get(pid)
        if product is None:
            raise RuleError("Có thiết bị đã không còn trong cửa hàng, vui lòng làm mới giỏ hàng.")
        if product["stock"] <= 0:
            raise RuleError(f'"{product["name"]}" đã bán hết.')
        if qty > product["stock"]:
            raise RuleError(
                f'Chỉ còn {product["stock"]} chiếc "{product["name"]}" trong kho.'
            )
        lines.append(Line(product_id=pid, quantity=qty, unit_price=product["price"]))
    return lines


def validate_customer(name: str, phone: str, email: str, address: str) -> None:
    """All four checkout fields are required."""
    missing = {
        "name": "Vui lòng nhập tên khách hàng.",
        "phone": "Vui lòng nhập số điện thoại.",
        "email": "Vui lòng nhập địa chỉ email.",
        "address": "Vui lòng nhập địa chỉ giao hàng.",
    }
    for field, message in missing.items():
        value = {"name": name, "phone": phone, "email": email, "address": address}[field]
        if not isinstance(value, str) or not value.strip():
            raise RuleError(message)

    if not PHONE_RE.match(phone.strip() or ""):
        raise RuleError(
            "Số điện thoại phải gồm đúng 10 chữ số, bắt đầu bằng 0 (ví dụ 0901234567)."
        )
    if not EMAIL_RE.match(email.strip() or ""):
        raise RuleError("Email không hợp lệ (ví dụ name@domain.com).")


def validate_product_fields(
    name: str, category: str, grade: str, battery, price: int, stock: int
) -> None:
    """Validation shared by admin add and edit."""
    if not isinstance(name, str) or not name.strip():
        raise RuleError("Vui lòng nhập tên thiết bị.")
    if category not in CATEGORIES:
        raise RuleError("Danh mục không hợp lệ.")
    if grade not in GRADES:
        raise RuleError("Cấp độ không hợp lệ.")
    if not isinstance(price, int) or price <= 0:
        raise RuleError("Giá phải lớn hơn 0.")
    if not isinstance(stock, int) or stock < 0:
        raise RuleError("Số lượng trong kho không hợp lệ.")
    if category in NEEDS_BATTERY:
        if not isinstance(battery, int) or not 0 <= battery <= 100:
            raise RuleError("Pin phải là số từ 0 đến 100 cho thiết bị này.")
    elif battery is not None:
        raise RuleError("Phụ kiện không có thông tin pin.")
