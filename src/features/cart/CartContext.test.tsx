import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QUANTITY, RATE_LIMITS } from '../../config/limits';
import { CartProvider, useCart } from './CartContext';

const watch = { id: 2, name: 'Smart Watch', price: 8999, image: '' };
const wrapper = ({ children }: { children: ReactNode }) => <CartProvider>{children}</CartProvider>;

describe('CartProvider.addItem', () => {
  it('adds and exposes total quantity / price', () => {
    const { result } = renderHook(useCart, { wrapper });
    act(() => {
      expect(result.current.addItem(watch, 3)).toEqual({ status: 'added', quantity: 3, capped: false });
    });
    expect(result.current.totalQuantity).toBe(3);
    expect(result.current.totalPrice).toBe(3 * 8999);
  });

  it('caps at the per-item maximum and then refuses', () => {
    const { result } = renderHook(useCart, { wrapper });
    act(() => void result.current.addItem(watch, QUANTITY.max - 1));
    act(() => {
      expect(result.current.addItem(watch, 5)).toEqual({ status: 'added', quantity: 1, capped: true });
    });
    act(() => {
      expect(result.current.addItem(watch, 1)).toEqual({ status: 'at-max' });
    });
  });

  it('rate limits rapid adds without changing the cart', () => {
    const { result } = renderHook(useCart, { wrapper });
    act(() => {
      for (let i = 0; i < RATE_LIMITS.addToCart.limit; i++) result.current.addItem(watch, 1);
    });
    let outcome: ReturnType<typeof result.current.addItem> | undefined;
    act(() => {
      outcome = result.current.addItem(watch, 1);
    });
    expect(outcome).toMatchObject({ status: 'rate-limited' });
    expect(result.current.totalQuantity).toBe(RATE_LIMITS.addToCart.limit);
  });
});
