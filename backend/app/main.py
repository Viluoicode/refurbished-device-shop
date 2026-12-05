"""FastAPI app: store API, admin API and /images static mount."""
from __future__ import annotations

import secrets
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select

from . import db, rules
from .seed import load_meta, seed_products

app = FastAPI(title="Take Ownership")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/images", StaticFiles(directory=db.IMAGES_DIR), name="images")

META = load_meta()


@app.on_event("startup")
def startup() -> None:
    db.create_all()
    seed_products()


def row_to_product(row) -> dict:
    return {
        "id": row.id,
        "name": row.name,
        "category": row.category,
        "grade": row.grade,
        "battery": row.battery,
        "price": row.price,
        "stock": row.stock,
        "image": row.image,
        "description": row.description,
    }


@app.get("/api/meta")
def get_meta() -> dict:
    return {
        "categories": META["categories"],
        "grades": META["grades"],
    }


@app.get("/api/products")
def list_products(
    q: str = Query(""),
    category: str = Query(""),
    grade: str = Query(""),
    sort: str = Query(""),
) -> list[dict]:
    stmt = select(db.products)
    if q:
        stmt = stmt.where(db.products.c.name.ilike(f"%{q}%"))
    if category:
        stmt = stmt.where(db.products.c.category == category)
    if grade:
        stmt = stmt.where(db.products.c.grade == grade)
    order_by = {
        "price_asc": db.products.c.price.asc(),
        "price_desc": db.products.c.price.desc(),
        "battery_asc": db.products.c.battery.asc(),
        "battery_desc": db.products.c.battery.desc(),
    }.get(sort, db.products.c.name.asc())
    stmt = stmt.order_by(order_by)
    with db.engine.connect() as conn:
        rows = conn.execute(stmt).fetchall()
    return [row_to_product(r) for r in rows]


@app.get("/api/products/{product_id}")
def get_product(product_id: str) -> dict:
    with db.engine.connect() as conn:
        row = conn.execute(
            select(db.products).where(db.products.c.id == product_id)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy thiết bị.")
    return row_to_product(row)


@app.get("/api/orders")
def lookup_orders(phone: str = Query(...)) -> list[dict]:
    """Customer order lookup by phone number."""
    if not phone.strip():
        raise HTTPException(status_code=422, detail="Vui lòng nhập số điện thoại.")
    with db.engine.connect() as conn:
        rows = conn.execute(
            select(db.orders)
            .where(db.orders.c.phone == phone.strip())
            .order_by(db.orders.c.created_at.desc())
        ).fetchall()
    return [
        {
            "code": o.code,
            "total": o.total,
            "status": o.status,
            "created_at": o.created_at,
        }
        for o in rows
    ]


@app.post("/api/orders")
async def place_order(request: Request) -> dict:
    body = await request.json()
    customer = body.get("customer", {})
    items = body.get("items", [])

    try:
        rules.validate_customer(
            customer.get("name"), customer.get("phone"),
            customer.get("email"), customer.get("address"),
        )
    except rules.RuleError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    with db.engine.begin() as conn:
        products = {
            r.id: {"name": r.name, "price": r.price, "stock": r.stock}
            for r in conn.execute(select(db.products)).fetchall()
        }
        try:
            lines = rules.validate_items(items, products)
        except rules.RuleError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

        subtotal, fee, total = rules.compute_totals(lines)

        code = "TO-" + secrets.token_hex(3).upper()
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            db.orders.insert().values(
                code=code,
                customer_name=customer["name"].strip(),
                phone=customer["phone"].strip(),
                email=customer["email"].strip(),
                address=customer["address"].strip(),
                shipping_fee=fee,
                total=total,
                status="New",
                created_at=now,
            )
        )
        for line in lines:
            conn.execute(
                db.order_lines.insert().values(
                    order_code=code,
                    product_id=line.product_id,
                    product_name=products[line.product_id]["name"],
                    unit_price=line.unit_price,
                    quantity=line.quantity,
                )
            )
            conn.execute(
                db.products.update()
                .where(db.products.c.id == line.product_id)
                .values(stock=products[line.product_id]["stock"] - line.quantity)
            )

    return {"code": code, "subtotal": subtotal, "shipping_fee": fee, "total": total}


ALLOWED_STATUSES = {"New", "Shipping", "Completed", "Cancelled"}


def restock_order(conn, order_code: str) -> None:
    """Put a cancelled order's items back into stock (within one transaction)."""
    lines = conn.execute(
        db.order_lines.select().where(db.order_lines.c.order_code == order_code)
    ).fetchall()
    for line in lines:
        row = conn.execute(
            db.products.select().where(db.products.c.id == line.product_id)
        ).fetchone()
        if row is not None:
            conn.execute(
                db.products.update()
                .where(db.products.c.id == line.product_id)
                .values(stock=row.stock + line.quantity)
            )


@app.put("/api/admin/orders/{code}/status")
async def admin_set_order_status(code: str, request: Request) -> dict:
    body = await request.json()
    status = str(body.get("status", ""))
    if status not in ALLOWED_STATUSES:
        raise HTTPException(
            status_code=422,
            detail="Trạng thái không hợp lệ (New, Shipping, Completed, Cancelled).",
        )

    with db.engine.begin() as conn:
        order = conn.execute(
            db.orders.select().where(db.orders.c.code == code)
        ).fetchone()
        if order is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng.")
        if order.status == status:
            return {"code": code, "status": status}
        if status == "Cancelled":
            restock_order(conn, code)
        elif order.status == "Cancelled":
            # moving out of Cancelled: take the stock back out
            lines = conn.execute(
                db.order_lines.select().where(db.order_lines.c.order_code == code)
            ).fetchall()
            for line in lines:
                row = conn.execute(
                    db.products.select().where(db.products.c.id == line.product_id)
                ).fetchone()
                if row is not None:
                    if row.stock < line.quantity:
                        raise HTTPException(
                            status_code=422,
                            detail=f'Không đủ kho để hủy trạng thái "Đã hủy" cho "{row.name}".',
                        )
                    conn.execute(
                        db.products.update()
                        .where(db.products.c.id == line.product_id)
                        .values(stock=row.stock - line.quantity)
                    )
        conn.execute(
            db.orders.update().where(db.orders.c.code == code).values(status=status)
        )
    return {"code": code, "status": status}


@app.get("/api/admin/overview")
def admin_overview() -> dict:
    with db.engine.connect() as conn:
        not_cancelled = (
            db.orders.select().where(db.orders.c.status != "Cancelled")
        )
        rows = conn.execute(not_cancelled).fetchall()
        all_orders = conn.execute(db.orders.select()).fetchall()
        low = conn.execute(
            db.products.select().where(db.products.c.stock <= 3)
        ).fetchall()

    return {
        "revenue": sum(o.total for o in rows),
        "order_count": len(all_orders),
        "low_stock": [
            {"id": p.id, "name": p.name, "stock": p.stock} for p in low
        ],
    }


@app.get("/api/admin/orders")
def admin_orders() -> list[dict]:
    with db.engine.connect() as conn:
        order_rows = conn.execute(
            select(db.orders).order_by(db.orders.c.created_at.desc(), db.orders.c.code.desc())
        ).fetchall()
        line_rows = conn.execute(select(db.order_lines)).fetchall()

    lines_by_order: dict[str, list[dict]] = {}
    for r in line_rows:
        lines_by_order.setdefault(r.order_code, []).append(
            {
                "product_id": r.product_id,
                "name": r.product_name,
                "unit_price": r.unit_price,
                "quantity": r.quantity,
            }
        )
    return [
        {
            "code": o.code,
            "customer": {
                "name": o.customer_name,
                "phone": o.phone,
                "email": o.email,
                "address": o.address,
            },
            "items": lines_by_order.get(o.code, []),
            "shipping_fee": o.shipping_fee,
            "total": o.total,
            "status": o.status,
            "created_at": o.created_at,
        }
        for o in order_rows
    ]


@app.post("/api/admin/products")
async def admin_add_product(request: Request) -> dict:
    body = await request.json()
    name = str(body.get("name", "")).strip()
    category = str(body.get("category", "")).strip()
    grade = str(body.get("grade", "")).strip()
    battery = body.get("battery")
    price = body.get("price")
    stock = body.get("stock")
    image = str(body.get("image") or "").strip() or None

    try:
        rules.validate_product_fields(name, category, grade, battery, price, stock)
    except rules.RuleError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    product_id = "p" + secrets.token_hex(4)[:6]
    with db.engine.begin() as conn:
        conn.execute(
            db.products.insert().values(
                id=product_id,
                name=name,
                category=category,
                grade=grade,
                battery=battery if category in rules.NEEDS_BATTERY else None,
                price=price,
                stock=stock,
                image=image,
                description=str(body.get("description") or "").strip(),
            )
        )
    return {"id": product_id}


@app.delete("/api/admin/products/{product_id}")
def admin_delete_product(product_id: str) -> dict:
    with db.engine.begin() as conn:
        row = conn.execute(
            select(db.products).where(db.products.c.id == product_id)
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy thiết bị.")
        conn.execute(db.products.delete().where(db.products.c.id == product_id))
    return {"deleted": product_id}


@app.put("/api/admin/products/{product_id}")
async def admin_edit_product(product_id: str, request: Request) -> dict:
    body = await request.json()
    with db.engine.connect() as conn:
        row = conn.execute(
            select(db.products).where(db.products.c.id == product_id)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy thiết bị.")

    name = str(body.get("name", row.name)).strip()
    category = str(body.get("category", row.category)).strip()
    grade = str(body.get("grade", row.grade)).strip()
    battery = body.get("battery", row.battery)
    price = body.get("price", row.price)
    stock = body.get("stock", row.stock)
    image = body.get("image", row.image)
    image = str(image).strip() or None if image is not None else None

    try:
        rules.validate_product_fields(name, category, grade, battery, price, stock)
    except rules.RuleError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    with db.engine.begin() as conn:
        conn.execute(
            db.products.update()
            .where(db.products.c.id == product_id)
            .values(
                name=name,
                category=category,
                grade=grade,
                battery=battery if category in rules.NEEDS_BATTERY else None,
                price=price,
                stock=stock,
                image=image,
                description=str(body.get("description", row.description) or "").strip(),
            )
        )
    return {"id": product_id}
