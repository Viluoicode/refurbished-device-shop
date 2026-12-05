export interface CartItem {
  product: { id: string; name: string; price: number; stock: number };
  quantity: number;
}

export type Cart = CartItem[];

export function cartUnits(cart: Cart): number {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

export function cartSubtotal(cart: Cart): number {
  return cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
}

export function shippingForSubtotal(subtotal: number): number {
  return subtotal >= 500_000 ? 0 : 30_000;
}
