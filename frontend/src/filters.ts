import type { Product } from './api';

/** Keep only devices whose battery is at least `min` percent.
 * Accessories (no battery) are hidden whenever a minimum is set. */
export function filterByMinBattery(products: Product[], min: number | null): Product[] {
  if (min == null) return products;
  return products.filter(
    (p) => p.battery != null && p.battery >= min,
  );
}
