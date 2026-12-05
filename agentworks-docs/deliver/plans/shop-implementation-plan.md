# Shop Implementation Plan (single unit: "shop")

Pre-approved by the user's build order (milestones 1-5, deadline 11:05); recorded in audit.md. Single source of truth for Implementation.

## Unit Context
- Delivers the whole required scope of docs/requirements.md (store, cart, checkout, admin, rules, tests).
- Interfaces: backend JSON API (`/api/...`), `/images` static, Vite proxy 5173→8000.
- Data: `products`, `orders`, `order_lines` tables in one SQLite file.

## Steps
- [x] 1. Root `package.json` (workspace, postinstall `uv sync`, dev/seed/test) and `pyproject.toml`.
- [x] 2. Backend: db, rules (shipping/stock), seed loader, API routes, `/images` mount, auto-seed.
- [x] 3. Backend tests (pytest: rules + API, own database).
- [x] 4. Frontend scaffold: Vite + React + TS, brand CSS, api client, cart context, shared components.
- [x] 5. Store pages: Home (grid, search, filters, Sold out), Product.
- [x] 6. Cart, Checkout (4 required fields), Confirmation.
- [x] 7. Admin Products (table, add, edit), Admin Orders (newest first).
- [x] 8. Vitest unit tests.
- [x] 9. Playwright e2e order test (`channel: 'chrome'`, self-started, own e2e.db).
- [x] 10. `SUBMISSION.md`.

All steps executed 2026-12-05; verified in Build and Verify.
