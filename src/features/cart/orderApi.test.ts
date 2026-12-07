import { RATE_LIMITS } from '../../config/limits';
import { RateLimitError } from '../../lib/rateLimiter';
import { placeOrder, resetCheckoutRateLimit } from './orderApi';

const lines = [{ product: { id: 1, name: 'Smart Watch', price: 8999, image: '' }, quantity: 2 }];

describe('placeOrder', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetCheckoutRateLimit();
  });
  afterEach(() => vi.useRealTimers());

  async function place() {
    const promise = placeOrder(lines);
    await vi.runAllTimersAsync();
    return promise;
  }

  it('returns an order summary', async () => {
    const order = await place();
    expect(order).toMatchObject({ totalQuantity: 2, totalPrice: 17998 });
    expect(order.id).toMatch(/^ORD-/);
  });

  it('rejects an empty cart', async () => {
    await expect(placeOrder([])).rejects.toThrow('empty');
  });

  it('returns the in-flight order for a double submit instead of placing two', async () => {
    const a = placeOrder(lines);
    const b = placeOrder(lines);
    expect(b).toBe(a);
    await vi.runAllTimersAsync();
    await a;
  });

  it('rate limits checkout attempts', async () => {
    for (let i = 0; i < RATE_LIMITS.checkout.limit; i++) await place();
    expect(() => placeOrder(lines)).toThrow(RateLimitError);
  });
});
