"""Unit tests for the shipping and stock rules (backend/app/rules.py)."""
import pytest

from backend.app import rules


class TestShippingFee:
    def test_free_from_500k(self):
        assert rules.shipping_fee(500_000) == 0

    def test_fee_below_500k(self):
        assert rules.shipping_fee(499_999) == 30_000

    def test_fee_for_small_cart(self):
        assert rules.shipping_fee(190_000) == 30_000

    def test_fee_for_big_cart(self):
        assert rules.shipping_fee(15_000_000) == 0


class TestComputeTotals:
    def test_totals_with_shipping(self):
        lines = [rules.Line("d01", 2, 190_000)]
        assert rules.compute_totals(lines) == (380_000, 30_000, 410_000)

    def test_totals_free_shipping(self):
        lines = [rules.Line("d01", 3, 190_000)]
        assert rules.compute_totals(lines) == (570_000, 0, 570_000)


class TestValidateItems:
    STOCK = {
        "d01": {"name": "Sạc USB-C", "price": 190_000, "stock": 30},
        "d02": {"name": "Fairphone", "price": 1_900_000, "stock": 0},
    }

    def test_valid_item(self):
        lines = rules.validate_items([{"product_id": "d01", "quantity": 2}], self.STOCK)
        assert lines == [rules.Line("d01", 2, 190_000)]

    def test_merges_same_product(self):
        lines = rules.validate_items(
            [{"product_id": "d01", "quantity": 1},
             {"product_id": "d01", "quantity": 1}],
            self.STOCK,
        )
        assert lines[0].quantity == 2

    def test_empty_cart_rejected(self):
        with pytest.raises(rules.RuleError):
            rules.validate_items([], self.STOCK)

    def test_sold_out_rejected(self):
        with pytest.raises(rules.RuleError, match="bán hết"):
            rules.validate_items([{"product_id": "d02", "quantity": 1}], self.STOCK)

    def test_over_stock_rejected(self):
        with pytest.raises(rules.RuleError, match="kho"):
            rules.validate_items([{"product_id": "d01", "quantity": 31}], self.STOCK)

    def test_unknown_product_rejected(self):
        with pytest.raises(rules.RuleError):
            rules.validate_items([{"product_id": "zz", "quantity": 1}], self.STOCK)

    def test_zero_quantity_rejected(self):
        with pytest.raises(rules.RuleError):
            rules.validate_items([{"product_id": "d01", "quantity": 0}], self.STOCK)

    def test_price_comes_from_db_not_client(self):
        lines = rules.validate_items(
            [{"product_id": "d01", "quantity": 1, "unit_price": 1}], self.STOCK
        )
        assert lines[0].unit_price == 190_000


class TestValidateCustomer:
    def test_all_fields_present(self):
        rules.validate_customer("An", "0901234567", "an@example.com", "Hà Nội")

    @pytest.mark.parametrize("field", ["name", "phone", "email", "address"])
    def test_missing_field(self, field):
        values = {"name": "An", "phone": "0901", "email": "a@b.c", "address": "HN"}
        values[field] = ""
        with pytest.raises(rules.RuleError):
            rules.validate_customer(
                values["name"], values["phone"], values["email"], values["address"]
            )


class TestValidateProductFields:
    def test_valid_laptop(self):
        rules.validate_product_fields("Mac", "laptop", "A", 92, 100_000, 3)

    def test_laptop_needs_battery(self):
        with pytest.raises(rules.RuleError):
            rules.validate_product_fields("Mac", "laptop", "A", None, 100_000, 3)

    def test_battery_bounds(self):
        with pytest.raises(rules.RuleError):
            rules.validate_product_fields("Mac", "laptop", "A", 101, 100_000, 3)

    def test_accessory_has_no_battery(self):
        with pytest.raises(rules.RuleError):
            rules.validate_product_fields("Sạc", "phu-kien", "A", 50, 100_000, 3)

    def test_accessory_without_battery_ok(self):
        rules.validate_product_fields("Sạc", "phu-kien", "A", None, 100_000, 3)

    def test_bad_grade(self):
        with pytest.raises(rules.RuleError):
            rules.validate_product_fields("Sạc", "phu-kien", "Z", None, 100_000, 3)

    def test_bad_price(self):
        with pytest.raises(rules.RuleError):
            rules.validate_product_fields("Sạc", "phu-kien", "A", None, 0, 3)


class TestContactValidation:
    def test_valid_phone_and_email(self):
        rules.validate_customer("An", "0901234567", "an@example.com", "Hà Nội")

    @pytest.mark.parametrize(
        "phone", ["", "090123456", "09012345678", "1901234567", "09012345a7", "0901 234 567"]
    )
    def test_bad_phone(self, phone):
        with pytest.raises(rules.RuleError):
            rules.validate_customer("An", phone, "an@example.com", "Hà Nội")

    @pytest.mark.parametrize("email", ["", "an", "an@", "@domain.com", "an@domain"])
    def test_bad_email(self, email):
        with pytest.raises(rules.RuleError):
            rules.validate_customer("An", "0901234567", email, "Hà Nội")
