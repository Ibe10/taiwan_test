import type { CartLine } from './types';

/** Sum of quantities (3 mice + 2 keyboards = 5), not the number of lines. */
export function totalQuantity(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function lineTotal(line: CartLine): number {
  return line.product.price * line.quantity;
}

export function totalPrice(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}
