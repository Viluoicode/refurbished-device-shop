"""Load seed/seed-products.json into the database."""
from __future__ import annotations

import json

from . import db


def load_meta() -> dict:
    with open(db.SEED_FILE, encoding="utf-8") as f:
        return json.load(f)


def seed_products() -> int:
    """Insert the 10 seed devices. Returns the number inserted."""
    data = load_meta()
    with db.engine.begin() as conn:
        existing = conn.execute(db.products.select()).fetchall()
        if existing:
            return 0
        conn.execute(
            db.products.insert(),
            [
                {
                    "id": p["id"],
                    "name": p["name"],
                    "category": p["category"],
                    "grade": p["grade"],
                    "battery": p["battery"],
                    "price": p["price"],
                    "stock": p["stock"],
                    "image": p["image"],
                    "description": p["description"],
                }
                for p in data["products"]
            ],
        )
    return len(data["products"])


def reset_to_sample() -> None:
    """Drop everything, recreate, and load the sample data (npm run seed)."""
    db.drop_all()
    db.create_all()
    seed_products()
