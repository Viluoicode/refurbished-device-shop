import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Cart, CartItem } from './cart';

interface CartStore {
  cart: Cart;
  units: number;
  add: (item: CartItem) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartStore | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>([]);

  const store = useMemo<CartStore>(() => {
    const units = cart.reduce((sum, item) => sum + item.quantity, 0);
    return {
      cart,
      units,
      add: (item) =>
        setCart((prev) => {
          const found = prev.find((i) => i.product.id === item.product.id);
          if (found) {
            return prev.map((i) =>
              i.product.id === item.product.id
                ? { ...i, quantity: Math.min(i.quantity + item.quantity, i.product.stock) }
                : i,
            );
          }
          return [...prev, item];
        }),
      setQuantity: (productId, quantity) =>
        setCart((prev) =>
          quantity <= 0
            ? prev.filter((i) => i.product.id !== productId)
            : prev.map((i) =>
                i.product.id === productId
                  ? { ...i, quantity: Math.min(quantity, i.product.stock) }
                  : i,
              ),
        ),
      remove: (productId) =>
        setCart((prev) => prev.filter((i) => i.product.id !== productId)),
      clear: () => setCart([]),
    };
  }, [cart]);

  return <CartContext.Provider value={store}>{children}</CartContext.Provider>;
}

export function useCart(): CartStore {
  const store = useContext(CartContext);
  if (!store) throw new Error('useCart must be used inside CartProvider');
  return store;
}
