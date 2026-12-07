import { QUANTITY } from '../../config/limits';
import type { Product } from '../products/types';
import type { CartLine } from './types';

export interface CartState {
  lines: CartLine[];
}

export type CartAction =
  | { type: 'add'; product: Product; quantity: number }
  | { type: 'setQuantity'; productId: number; quantity: number }
  | { type: 'remove'; productId: number }
  | { type: 'clear' };

export const emptyCart: CartState = { lines: [] };

export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return QUANTITY.min;
  return Math.min(QUANTITY.max, Math.max(QUANTITY.min, Math.trunc(quantity)));
}

/**
 * Pure cart state transitions. Quantities always stay within
 * [QUANTITY.min, QUANTITY.max]; removing a line is an explicit `remove`,
 * never a side effect of lowering the quantity.
 */
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      if (action.quantity <= 0) return state;
      const existing = state.lines.find((line) => line.product.id === action.product.id);
      if (!existing) {
        return { lines: [...state.lines, { product: action.product, quantity: clampQuantity(action.quantity) }] };
      }
      return {
        lines: state.lines.map((line) =>
          line === existing ? { ...line, quantity: clampQuantity(line.quantity + action.quantity) } : line,
        ),
      };
    }
    case 'setQuantity':
      return {
        lines: state.lines.map((line) =>
          line.product.id === action.productId ? { ...line, quantity: clampQuantity(action.quantity) } : line,
        ),
      };
    case 'remove':
      return { lines: state.lines.filter((line) => line.product.id !== action.productId) };
    case 'clear':
      return emptyCart;
  }
}
