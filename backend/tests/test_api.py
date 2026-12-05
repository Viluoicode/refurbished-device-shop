"""API tests through the FastAPI TestClient, on the test database."""
import pytest
from fastapi.testclient import TestClient

from backend.app import db
from backend.app.main import app
from backend.app.seed import seed_products


@pytest.fixture()
def client():
    db.drop_all()
    db.create_all()
    seed_products()
    with TestClient(app) as c:
        yield c


def test_meta(client):
    r = client.get("/api/meta")
    assert r.status_code == 200
    assert len(r.json()["categories"]) == 4
    assert len(r.json()["grades"]) == 4


def test_list_all_products(client):
    r = client.get("/api/products")
    assert r.status_code == 200
    assert len(r.json()) == 10


def test_search_case_insensitive(client):
    r = client.get("/api/products", params={"q": "MACBOOK"})
    assert [p["id"] for p in r.json()] == ["d01"]


def test_filter_category_and_grade(client):
    r = client.get("/api/products", params={"category": "phu-kien"})
    assert all(p["category"] == "phu-kien" for p in r.json())
    assert len(r.json()) == 2

    r = client.get("/api/products", params={"grade": "A"})
    assert {p["id"] for p in r.json()} == {"d01", "d04", "d07", "d09"}


def test_get_product_404(client):
    assert client.get("/api/products/zz").status_code == 404


def _place(client, name="An", phone="0901234567",
           email="an@example.com", address="Hà Nội",
           items=(("d05", 2),)):
    return client.post(
        "/api/orders",
        json={
            "customer": {"name": name, "phone": phone, "email": email, "address": address},
            "items": [{"product_id": pid, "quantity": qty} for pid, qty in items],
        },
    )


def test_place_order_and_stock_drop(client):
    before = client.get("/api/products", params={"q": "Pixel"}).json()[0]["stock"]
    r = _place(client, items=(("d05", 2),))
    assert r.status_code == 200
    body = r.json()
    # 2 x 4.900.000 = 9.800.000 >= 500.000 -> free shipping
    assert body["shipping_fee"] == 0
    assert body["total"] == 9_800_000
    after = client.get("/api/products", params={"q": "Pixel"}).json()[0]["stock"]
    assert after == before - 2


def test_order_with_shipping_fee(client):
    r = _place(client, items=(("d09", 1),))  # 190.000 < 500.000
    assert r.json()["shipping_fee"] == 30_000
    assert r.json()["total"] == 220_000


def test_order_missing_field_rejected(client):
    r = _place(client, name="")
    assert r.status_code == 422
    assert "tên" in r.json()["detail"].lower()
    assert client.get("/api/admin/orders").json() == []


def test_order_sold_out_rejected(client):
    r = _place(client, items=(("d03", 1),))  # Dell XPS 13, stock 0
    assert r.status_code == 422
    assert "bán hết" in r.json()["detail"]


def test_order_over_stock_rejected(client):
    r = _place(client, items=(("d06", 3),))  # Fairphone, stock 2
    assert r.status_code == 422
    assert "kho" in r.json()["detail"]


def test_admin_orders_newest_first(client):
    _place(client, items=(("d09", 1),))
    _place(client, items=(("d05", 1),))
    orders = client.get("/api/admin/orders").json()
    assert len(orders) == 2
    assert orders[0]["created_at"] >= orders[1]["created_at"]
    assert orders[0]["status"] == "New"


def test_admin_add_and_edit_product(client):
    r = client.post(
        "/api/admin/products",
        json={
            "name": "Sạc thử", "category": "phu-kien", "grade": "A",
            "battery": None, "price": 100_000, "stock": 5,
            "description": "Thử", "image": "images/usb-c-charger-20w.jpg",
        },
    )
    assert r.status_code == 200
    pid = r.json()["id"]
    product = client.get(f"/api/products/{pid}").json()
    assert product["battery"] is None

    r = client.put(
        f"/api/admin/products/{pid}",
        json={"name": "Sạc thử 2", "stock": 9, "price": 120_000},
    )
    assert r.status_code == 200
    product = client.get(f"/api/products/{pid}").json()
    assert product["name"] == "Sạc thử 2"
    assert product["stock"] == 9
    assert product["price"] == 120_000

    # edit shows up in the store list
    names = [p["name"] for p in client.get("/api/products", params={"q": "Sạc"}).json()]
    assert "Sạc thử 2" in names


def test_admin_add_laptop_requires_battery(client):
    r = client.post(
        "/api/admin/products",
        json={"name": "X", "category": "laptop", "grade": "A",
              "battery": None, "price": 100_000, "stock": 1},
    )
    assert r.status_code == 422
    assert "pin" in r.json()["detail"].lower()


def test_sort_by_price(client):
    r = client.get("/api/products", params={"sort": "price_asc"})
    prices = [p["price"] for p in r.json()]
    assert prices == sorted(prices)
    assert prices[0] == 190_000  # USB-C charger

    r = client.get("/api/products", params={"sort": "price_desc"})
    prices = [p["price"] for p in r.json()]
    assert prices == sorted(prices, reverse=True)


def test_sort_by_battery(client):
    r = client.get("/api/products", params={"sort": "battery_desc"})
    batteries = [p["battery"] for p in r.json() if p["battery"] is not None]
    assert batteries == sorted(batteries, reverse=True)
    assert r.json()[0]["battery"] == 95  # iPad


def test_admin_delete_product(client):
    r = client.delete("/api/admin/products/d06")
    assert r.status_code == 200
    assert client.get("/api/products/d06").status_code == 404
    assert len(client.get("/api/products").json()) == 9
    assert client.delete("/api/admin/products/d06").status_code == 404


def _stock(client, pid):
    return client.get(f"/api/products/{pid}").json()["stock"]


def test_admin_cancel_restores_stock(client):
    before = _stock(client, "d05")
    code = _place(client, items=(("d05", 2),)).json()["code"]
    assert _stock(client, "d05") == before - 2

    r = client.put(f"/api/admin/orders/{code}/status", json={"status": "Cancelled"})
    assert r.status_code == 200
    assert r.json()["status"] == "Cancelled"
    assert _stock(client, "d05") == before  # items back in stock

    # cancelling twice must not restore stock again
    r = client.put(f"/api/admin/orders/{code}/status", json={"status": "Cancelled"})
    assert r.status_code == 200
    assert _stock(client, "d05") == before

    # moving out of Cancelled takes the stock back out
    r = client.put(f"/api/admin/orders/{code}/status", json={"status": "New"})
    assert r.status_code == 200
    assert _stock(client, "d05") == before - 2


def test_admin_status_validation(client):
    code = _place(client, items=(("d09", 1),)).json()["code"]
    r = client.put(f"/api/admin/orders/{code}/status", json={"status": "Nope"})
    assert r.status_code == 422
    r = client.put("/api/admin/orders/TO-XXX/status", json={"status": "Shipping"})
    assert r.status_code == 404
    r = client.put(f"/api/admin/orders/{code}/status", json={"status": "Completed"})
    assert r.status_code == 200
    orders = client.get("/api/admin/orders").json()
    assert orders[0]["status"] == "Completed"


def test_admin_overview(client):
    # seed: d03 and d08 are sold out (0), d04 stock 3, d06 stock 2 -> low_stock
    ov = client.get("/api/admin/overview").json()
    assert ov["revenue"] == 0
    assert ov["order_count"] == 0
    assert {d["id"] for d in ov["low_stock"]} == {"d03", "d04", "d06", "d08"}

    # two orders: one 9.800.000 (free shipping), one 220.000 (30.000 shipping)
    _place(client, items=(("d05", 2),))
    code2 = _place(client, items=(("d09", 1),)).json()["code"]

    ov = client.get("/api/admin/overview").json()
    assert ov["order_count"] == 2
    assert ov["revenue"] == 9_800_000 + 220_000

    # cancelled orders drop out of revenue but stay counted
    client.put(f"/api/admin/orders/{code2}/status", json={"status": "Cancelled"})
    ov = client.get("/api/admin/overview").json()
    assert ov["order_count"] == 2
    assert ov["revenue"] == 9_800_000


def test_order_lookup_by_phone(client):
    # two orders for one phone, one for another
    _place(client, name="An", phone="0901234567", items=(("d09", 1),))
    _place(client, name="An", phone="0901234567", items=(("d05", 1),))
    _place(client, name="Bình", phone="0912345678", items=(("d09", 2),))

    r = client.get("/api/orders", params={"phone": "0901234567"})
    assert r.status_code == 200
    mine = r.json()
    assert len(mine) == 2
    assert all(o["code"].startswith("TO-") for o in mine)
    assert {"code", "total", "status", "created_at"} <= set(mine[0].keys())
    assert mine[0]["created_at"] >= mine[1]["created_at"]  # newest first

    r = client.get("/api/orders", params={"phone": "0123456789"})
    assert r.json() == []

    r = client.get("/api/orders", params={"phone": " "})
    assert r.status_code == 422
