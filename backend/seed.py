"""CLI entry point for `npm run seed` (uv run python -m backend.seed)."""
from .app import seed as seed_module


def main() -> None:
    seed_module.reset_to_sample()
    print("Đã đặt lại dữ liệu mẫu: 10 thiết bị, không có đơn hàng.")


if __name__ == "__main__":
    main()
