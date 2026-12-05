# Requirements (Lean)

The authoritative, complete specification is [`docs/requirements.md`](../../docs/requirements.md). This document records the intent check and the build decisions; nothing here overrides that spec.

## Intent Check

- **User request**: Build the Take Ownership web shop (store + admin) per docs/requirements.md, docs/TECH_STACK.md, docs/BRAND.md and seed/seed-products.json.
- **Request type**: New project (greenfield).
- **Scope**: Multiple components (React frontend, FastAPI backend, SQLite, tests, npm orchestration).
- **Complexity**: Moderate — clear spec, fixed stack, local-only runtime.
- **Detail level**: Lean (user instruction: 90-minute budget, few credits).

## Functional Requirements (required scope only)

1. Root `package.json` with npm workspace `frontend/`, `postinstall: uv sync`, scripts `dev`, `seed`, `test`.
2. FastAPI backend (`backend/`), SQLAlchemy Core, one SQLite file; auto-seeds from `seed/seed-products.json` on a fresh database; serves `seed/images` at `/images`.
3. Store: home grid (photo, name, price, grade badge, battery number + bar), search by name (case-insensitive), category and grade filters, "Sold out" for stock 0; product page with description, grade meaning, battery bar, stock, quantity picker, add to cart.
4. Cart: unit count always in header; change quantities, remove lines, subtotal, shipping, total.
5. Checkout: name, phone, email, address — all required; Vietnamese error messages; no online payment.
6. Confirmation page: order code and total.
7. Admin products: table with grade and battery, add and edit.
8. Admin orders: newest first, order code, customer, total, status.
9. Rules module (one backend module): shipping (free ≥ 500.000 ₫, else 30.000 ₫), stock (sold-out or over-stock rejected, order lowers stock). pytest tests for both.
10. Tests: Vitest unit tests, pytest backend tests, one Playwright e2e order test with `channel: 'chrome'`, all under `npm test` with its own database.

## Build Decisions (mine, within the spec)

- Admin lives at `/admin` (no sign-in; the spec excludes authentication).
- Order code format: `TO-` + 6 characters (e.g. `TO-4F7K2A`).
- Backend serves the frontend in dev via Vite proxy; `npm run dev` starts both (concurrently).
- API base: `http://localhost:8000` (Vite proxy `/api`).
- Accessories: battery `null`, admin form hides battery for that category.
- Money is an integer VND in the backend; the frontend formats `190.000 ₫`.

## Non-Functional Requirements (lean)

- Runs locally, no internet needed (Google Fonts exception only).
- Data persists across refresh and restart; `npm run seed` resets to sample data and deletes orders.
- No browser console errors; loading, empty and error states on every page; buttons disabled while saving.
- Vietnamese UI labels; Instrument Sans; Sea Green `#06D6A0`; background `#F0F4F5`; white rounded cards, no borders; distinct color per grade.

## Out of Scope (until everything required passes)

All "Extras, if there's time" items in docs/requirements.md.

## Acceptance

The 8 success criteria in docs/requirements.md, operationally: `npm install`, `npm run dev`, `npm run seed`, `npm test` all work from the repo root; home shows all 10 seed devices with correct photo, price, grade, battery; a full order can be placed, lowers stock, and appears in admin; `npm test` passes.
