import { expect, test } from '@playwright/test';

test('place a full order end to end', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));

  await page.goto('/');

  // All 10 seed devices show on the home page.
  const cards = page.getByTestId(/^product-card-/);
  await expect(cards).toHaveCount(10);

  // Pick the Google Pixel 6 (stock 8 in the seed data).
  const pixel = page.locator('[data-testid="product-card-d05"]');
  await expect(pixel).toContainText('Google Pixel 6');
  await pixel.click();

  // Product page: set quantity 2 and add to cart.
  const stockBefore = Number(
    (await page.getByText(/Trong kho: \d+ chiếc/).innerText()).match(/\d+/)![0],
  );
  await page.getByTestId('quantity-input').fill('2');
  await page.getByTestId('add-to-cart').click();

  // Cart: header shows 2 units, total is 9.800.000 (free shipping).
  await expect(page.getByTestId('cart-link')).toContainText('Giỏ hàng · 2');
  await expect(page.getByTestId('cart-total')).toHaveText('9.800.000 ₫');

  // Cart survives a browser refresh (localStorage).
  await page.reload();
  await expect(page.getByTestId('cart-link')).toContainText('Giỏ hàng · 2');
  await expect(page.getByTestId('cart-total')).toHaveText('9.800.000 ₫');
  await page.getByTestId('go-checkout').click();

  // Checkout: empty fields are rejected with Vietnamese messages.
  await page.getByTestId('place-order').click();
  await expect(page.getByText('Vui lòng nhập họ và tên.')).toBeVisible();

  // Fill the four required fields and place the order.
  await page.getByTestId('checkout-name').fill('Trần Văn An');
  await page.getByTestId('checkout-phone').fill('0901234567');
  await page.getByTestId('checkout-email').fill('an@example.com');
  await page.getByTestId('checkout-address').fill('Số 1 Phố Cầu Giấy, Hà Nội');
  await page.getByTestId('place-order').click();

  // Confirmation: order code and total.
  const code = page.getByTestId('order-code');
  await expect(code).toContainText(/^TO-/, { timeout: 15_000 });
  await expect(page.getByTestId('order-total')).toHaveText('9.800.000 ₫');
  const orderCode = await code.innerText();

  // Admin: the order appears, newest first.
  await page.goto('/admin/orders');
  const firstRow = page.locator('[data-testid^="admin-order-"]').first();
  await expect(firstRow).toContainText(orderCode);
  await expect(firstRow).toContainText('Trần Văn An');

  // Stock dropped by 2 on the product page.
  await page.goto('/');
  await expect(pixel).toContainText('Google Pixel 6');
  await pixel.click();
  await expect(page.getByText(`Trong kho: ${stockBefore - 2} chiếc`)).toBeVisible();

  // No console errors anywhere in the flow.
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([]);
});
