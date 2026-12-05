"""Database engine, tables and connection helpers (SQLAlchemy Core, no raw SQL)."""
import os
from pathlib import Path

from sqlalchemy import Column, Float, Integer, MetaData, String, Table, Text, create_engine

ROOT = Path(__file__).resolve().parents[2]

DB_PATH = ROOT / (os.environ.get("TAKE_DB", "take.db"))
SEED_FILE = ROOT / "seed" / "seed-products.json"
IMAGES_DIR = ROOT / "seed" / "images"

engine = create_engine(
    f"sqlite:///{DB_PATH}",
    connect_args={"check_same_thread": False},
)

metadata = MetaData()

products = Table(
    "products",
    metadata,
    Column("id", String, primary_key=True),
    Column("name", Text, nullable=False),
    Column("category", String, nullable=False),
    Column("grade", String, nullable=False),
    Column("battery", Integer, nullable=True),
    Column("price", Integer, nullable=False),
    Column("stock", Integer, nullable=False, default=0),
    Column("image", Text, nullable=True),
    Column("description", Text, nullable=False, default=""),
)

orders = Table(
    "orders",
    metadata,
    Column("code", String, primary_key=True),
    Column("customer_name", Text, nullable=False),
    Column("phone", Text, nullable=False),
    Column("email", Text, nullable=False),
    Column("address", Text, nullable=False),
    Column("shipping_fee", Integer, nullable=False),
    Column("total", Integer, nullable=False),
    Column("status", String, nullable=False, default="New"),
    Column("created_at", String, nullable=False),
)

order_lines = Table(
    "order_lines",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("order_code", String, nullable=False),
    Column("product_id", String, nullable=False),
    Column("product_name", Text, nullable=False),
    Column("unit_price", Integer, nullable=False),
    Column("quantity", Integer, nullable=False),
)


def create_all() -> None:
    metadata.create_all(engine)


def drop_all() -> None:
    metadata.drop_all(engine)
