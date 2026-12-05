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

All six extras from docs/requirements.md are done:

1. **Sort products** by price or battery (toolbar select, backend `sort` parameter).
2. **Cart survives a browser refresh** (localStorage; verified by a reload step in the e2e test).
3. **Checkout validation**: phone must be exactly 10 digits starting with `0`; email must look like `name@domain.com` (checked in the frontend and the backend).
4. **Delete a product in admin**, with a confirmation dialog.
5. **Change an order's status in admin**; a move to Cancelled puts its items back in stock, and moving it out of Cancelled takes them back out.
6. **Admin overview**: revenue (every order not cancelled, shipping included), order count, and devices running low (stock ≤ 3, sold-out included).

7. **Order lookup**: the "Tra cứu đơn hàng" page in the header — a customer enters their phone number and sees their orders with code, total, status and date (backend endpoint tested with pytest).

Self-chosen extra — "Minh bạch tình trạng máy: lọc theo pin tối thiểu và cảnh báo còn ít hàng": a "Pin tối thiểu" filter on the home toolbar (Tất cả, ≥ 70%, ≥ 80%, ≥ 90%; accessories are hidden when a minimum is set) and a "Còn ít hàng" badge on product cards and the product page whenever 1 ≤ stock ≤ 3. Battery color bands: Sea Green above 50%, Marigold at 21-50%, Raspberry at 20% and below.
