# Integration Test Instructions

The e2e test (`e2e/order.spec.ts`, run by `npm test`) is the integration check: it starts the real backend and frontend, opens the home page, asserts all 10 seed devices, orders a Google Pixel 6 (qty 2), checks the cart unit count in the header (2), the total (9.800.000 ₫, free shipping), the four required checkout fields (empty submit rejected in Vietnamese), the confirmation (order code + total), the order in admin (newest first), the stock drop (8 → 6) and zero console errors.
