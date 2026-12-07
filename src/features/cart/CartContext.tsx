import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { QUANTITY, RATE_LIMITS } from '../../config/limits';
import { createRateLimiter } from '../../lib/rateLimiter';
import type { Product } from '../products/types';
import { cartReducer, emptyCart } from './cartReducer';
import { totalPrice, totalQuantity } from './selectors';
import type { CartLine } from './types';

export type AddResult =
  | { status: 'added'; quantity: number; capped: boolean }
  | { status: 'at-max' }
  | { status: 'rate-limited'; retryAfterMs: number };

interface CartContextValue {
  lines: CartLine[];
  totalQuantity: number;
  totalPrice: number;
  /** Adds `quantity` (capped at the per-item maximum); rate limited. */
  addItem: (product: Product, quantity: number) => AddResult;
  setQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children, initialLines = [] }: { children: ReactNode; initialLines?: CartLine[] }) {
  const [state, dispatch] = useReducer(cartReducer, initialLines.length ? { lines: initialLines } : emptyCart);
  const [addLimiter] = useState(() => createRateLimiter(RATE_LIMITS.addToCart));

  // Lets addItem stay referentially stable (so memoised product cards do not
  // re-render on every cart change) while still reading the latest lines.
  const linesRef = useRef(state.lines);
  useEffect(() => {
    linesRef.current = state.lines;
  }, [state.lines]);

  const addItem = useCallback(
    (product: Product, quantity: number): AddResult => {
      const inCart = linesRef.current.find((line) => line.product.id === product.id)?.quantity ?? 0;
      const room = QUANTITY.max - inCart;
      if (room <= 0) return { status: 'at-max' };

      const permit = addLimiter.tryAcquire();
      if (!permit.ok) return { status: 'rate-limited', retryAfterMs: permit.retryAfterMs };

      const added = Math.min(room, quantity);
      dispatch({ type: 'add', product, quantity: added });
      linesRef.current = cartReducer({ lines: linesRef.current }, { type: 'add', product, quantity: added }).lines;
      return { status: 'added', quantity: added, capped: added < quantity };
    },
    [addLimiter],
  );

  const setQuantity = useCallback((productId: number, quantity: number) => {
    dispatch({ type: 'setQuantity', productId, quantity });
  }, []);
  const removeItem = useCallback((productId: number) => dispatch({ type: 'remove', productId }), []);
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines: state.lines,
      totalQuantity: totalQuantity(state.lines),
      totalPrice: totalPrice(state.lines),
      addItem,
      setQuantity,
      removeItem,
      clear,
    }),
    [state.lines, addItem, setQuantity, removeItem, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('useCart must be used inside <CartProvider>');
  return cart;
}
