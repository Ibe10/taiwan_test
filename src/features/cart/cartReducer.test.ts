import { QUANTITY } from '../../config/limits';
import type { Product } from '../products/types';
import { cartReducer, clampQuantity, emptyCart, type CartState } from './cartReducer';
import { lineTotal, totalPrice, totalQuantity } from './selectors';

const mouse: Product = { id: 4, name: 'Wireless Mouse', price: 899, image: '' };
const keyboard: Product = { id: 5, name: 'Mechanical Keyboard', price: 3999, image: '' };

const add = (state: CartState, product: Product, quantity: number) =>
  cartReducer(state, { type: 'add', product, quantity });

describe('cartReducer', () => {
  it('adds a new line with the requested quantity', () => {
    const state = add(emptyCart, mouse, 3);
    expect(state.lines).toEqual([{ product: mouse, quantity: 3 }]);
  });

  it('merges repeated adds into one line', () => {
    const state = add(add(emptyCart, mouse, 2), mouse, 5);
    expect(state.lines).toHaveLength(1);
    expect(state.lines[0]?.quantity).toBe(7);
  });

  it('caps merged quantity at the per-item maximum', () => {
    const state = add(add(emptyCart, mouse, 90), mouse, 20);
    expect(state.lines[0]?.quantity).toBe(QUANTITY.max);
  });

  it('ignores non-positive adds', () => {
    expect(add(emptyCart, mouse, 0)).toBe(emptyCart);
  });

  it('sets a quantity by more than one at a time (bug #5)', () => {
    const state = cartReducer(add(emptyCart, mouse, 1), { type: 'setQuantity', productId: mouse.id, quantity: 12 });
    expect(state.lines[0]?.quantity).toBe(12);
  });

  it('clamps setQuantity instead of silently deleting the line', () => {
    let state = add(emptyCart, mouse, 3);
    state = cartReducer(state, { type: 'setQuantity', productId: mouse.id, quantity: 0 });
    expect(state.lines[0]?.quantity).toBe(QUANTITY.min);
    state = cartReducer(state, { type: 'setQuantity', productId: mouse.id, quantity: 1000 });
    expect(state.lines[0]?.quantity).toBe(QUANTITY.max);
  });

  it('removes and clears', () => {
    const state = add(add(emptyCart, mouse, 1), keyboard, 1);
    expect(cartReducer(state, { type: 'remove', productId: mouse.id }).lines.map((l) => l.product.id)).toEqual([5]);
    expect(cartReducer(state, { type: 'clear' })).toEqual(emptyCart);
  });

  it('does not mutate the previous state', () => {
    const before = add(emptyCart, mouse, 1);
    const snapshot = structuredClone(before);
    add(before, mouse, 1);
    cartReducer(before, { type: 'setQuantity', productId: mouse.id, quantity: 9 });
    expect(before).toEqual(snapshot);
  });
});

describe('clampQuantity', () => {
  it.each([
    [5, 5],
    [0, 1],
    [-3, 1],
    [2.7, 2],
    [Number.NaN, 1],
    [500, 99],
  ])('%s → %s', (input, expected) => expect(clampQuantity(input)).toBe(expected));
});

describe('selectors', () => {
  const lines = [
    { product: mouse, quantity: 3 },
    { product: keyboard, quantity: 2 },
  ];

  it('totalQuantity sums quantities, not lines', () => {
    expect(totalQuantity(lines)).toBe(5);
    expect(totalQuantity([])).toBe(0);
  });

  it('computes line and cart totals', () => {
    expect(lineTotal(lines[0]!)).toBe(2697);
    expect(totalPrice(lines)).toBe(2697 + 7998);
  });
});
