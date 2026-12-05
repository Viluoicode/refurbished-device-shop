# Unit Test Instructions

- Frontend: `npm --prefix frontend run test` (Vitest) — 8 tests: cart unit count, subtotal, shipping display, money format (`190.000 ₫`).
- Backend: `uv run python -m pytest backend/tests -q` — 39 tests: shipping fee and stock rules, checkout field validation, order placement, stock decrement, admin add/edit, filters and search.

Both run automatically inside `npm test`. Own databases; they never touch `take.db`.
