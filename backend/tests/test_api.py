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
