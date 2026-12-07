import { LATENCY_MS, RATE_LIMITS } from '../../config/limits';
import { assertWithinLimit, createRateLimiter } from '../../lib/rateLimiter';
import { sleep } from '../../lib/sleep';
import { totalPrice, totalQuantity } from './selectors';
import type { CartLine, Order } from './types';

const limiter = createRateLimiter(RATE_LIMITS.checkout);
let inFlight: Promise<Order> | null = null;

function orderId(): string {
  return `ORD-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296)
    .toString(36)
    .toUpperCase()
    .padStart(2, '0')}`;
}

/**
 * Mock of `POST /orders`. Checkout ends here: there is no payment step.
 * A second call while one is in flight gets the same promise (no double
 * orders from a double tap); too many attempts throw `RateLimitError`.
 */
export function placeOrder(lines: readonly CartLine[]): Promise<Order> {
  if (inFlight) return inFlight;
  if (lines.length === 0) return Promise.reject(new Error('The cart is empty'));
  assertWithinLimit(limiter, 'Too many checkout attempts');

  const snapshot = lines.map((line) => ({ ...line }));
  inFlight = sleep(LATENCY_MS.checkout)
    .then(() => ({
      id: orderId(),
      totalQuantity: totalQuantity(snapshot),
      totalPrice: totalPrice(snapshot),
      placedAt: new Date().toISOString(),
    }))
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/** Test helper. */
export function resetCheckoutRateLimit(): void {
  limiter.reset();
  inFlight = null;
}
