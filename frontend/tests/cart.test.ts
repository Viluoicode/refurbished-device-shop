import { describe, expect, it } from 'vitest';
import { cartSubtotal, cartUnits, shippingForSubtotal, type Cart } from '../src/cart';
import { money } from '../src/format';

const cart: Cart = [
  { product: { id: 'd01', name: 'MacBook Air M1', price: 14_900_000, stock: 4 }, quantity: 1 },
  { product: { id: 'd09', name: 'Sạc USB-C 20 W', price: 190_000, stock: 30 }, quantity: 3 },
];

describe('cart units', () => {
  it('counts every unit, not lines', () => {
    expect(cartUnits(cart)).toBe(4);
  });

  it('empty cart has zero units', () => {
    expect(cartUnits([])).toBe(0);
  });
});

describe('cart subtotal', () => {
  it('sums price × quantity', () => {
    expect(cartSubtotal(cart)).toBe(15_470_000);
  });
});

describe('shipping display', () => {
  it('is 30.000 below 500.000', () => {
    expect(shippingForSubtotal(190_000)).toBe(30_000);
  });

  it('is free from 500.000', () => {
    expect(shippingForSubtotal(500_000)).toBe(0);
    expect(shippingForSubtotal(15_470_000)).toBe(0);
  });

  it('total = subtotal + shipping', () => {
    const subtotal = cartSubtotal(cart);
    const total = subtotal + shippingForSubtotal(subtotal);
    expect(total).toBe(15_470_000);
  });
});

describe('money format', () => {
  it('shows Vietnamese grouping and currency', () => {
    expect(money(190_000)).toBe('190.000 ₫');
    expect(money(15_470_000)).toBe('15.470.000 ₫');
  });

  it('shows zero', () => {
    expect(money(0)).toBe('0 ₫');
  });
});
