# Take Ownership — Submission

A local web shop for refurbished devices, built to docs/requirements.md.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173. The admin area is at /admin/products and /admin/orders.

`npm run seed` resets to the sample data. `npm test` runs every test.

## What is in it

- **Store** (Vietnamese UI): home grid with all 10 seed devices — photo, price, grade badge, battery as number + bar — name search, category and grade filters, "Hết hàng" for sold-out; product page with description, grade meaning, battery, stock, quantity picker; cart with unit count in the header, subtotal, shipping (free from 500.000 ₫, else 30.000 ₫) and total; checkout with the four required fields (name, phone, email, address) and Vietnamese error messages; confirmation with order code and total.
- **Admin**: product table (grade, battery) with add and edit; orders table newest first.
- **Backend** (`backend/app`): FastAPI, SQLAlchemy Core, one SQLite file, auto-seeds on first run, serves `seed/images`. Shipping and stock rules live in `backend/app/rules.py` — the backend is the source of truth for prices, stock and totals; the frontend never computes the total it saves.
- **Tests**: 8 Vitest unit tests, 39 pytest tests (including shipping and stock), and one Playwright e2e that places a full order in installed Chrome and asserts the stock drops. All run via `npm test`, each on its own database.

## Quality notes

Loading, empty and error states on every page; buttons disabled while saving; no browser console errors (asserted in the e2e). Brand: Instrument Sans, Sea Green `#06D6A0` on `#F0F4F5`, white rounded borderless cards, one color per grade, money like `190.000 ₫`.

## Extras

Out of scope per the budget; the required scope passes everything first.
