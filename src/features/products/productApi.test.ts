import { RATE_LIMITS } from '../../config/limits';
import { RateLimitError } from '../../lib/rateLimiter';
import { CATALOG } from './catalog';
import { filterProducts, getProducts, resetProductRateLimit } from './productApi';

describe('filterProducts', () => {
  it('matches case-insensitively anywhere in the name', () => {
    expect(filterProducts(CATALOG, 'MOUSE').map((p) => p.name)).toEqual(['Wireless Mouse']);
    expect(filterProducts(CATALOG, 'speaker').map((p) => p.name)).toEqual(['Desktop Speaker', 'Bluetooth Speaker']);
  });

  it('returns everything for a blank query and nothing for a miss', () => {
    expect(filterProducts(CATALOG, '   ')).toHaveLength(CATALOG.length);
    expect(filterProducts(CATALOG, 'zzz')).toEqual([]);
  });
});

describe('getProducts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetProductRateLimit();
  });
  afterEach(() => vi.useRealTimers());

  async function call(params: Parameters<typeof getProducts>[0]) {
    const promise = getProducts(params);
    await vi.runAllTimersAsync();
    return promise;
  }

  it('paginates', async () => {
    const first = await call({ page: 1, pageSize: 8 });
    const last = await call({ page: 3, pageSize: 8 });
    expect(first.items).toHaveLength(8);
    expect(first.hasMore).toBe(true);
    expect(last.items).toHaveLength(8);
    expect(last.hasMore).toBe(false);
    expect(first.total).toBe(CATALOG.length);
  });

  it('filters by query before paginating', async () => {
    const result = await call({ query: 'usb' });
    expect(result.items.map((p) => p.name)).toEqual(['USB Flash Drive', '65W USB-C Charger', 'USB-C Hub']);
    expect(result.hasMore).toBe(false);
  });

  it('throws RateLimitError after too many calls and recovers after the window', async () => {
    for (let i = 0; i < RATE_LIMITS.products.limit; i++) await call({});
    await expect(getProducts({})).rejects.toBeInstanceOf(RateLimitError);
    vi.advanceTimersByTime(RATE_LIMITS.products.windowMs);
    await expect(call({})).resolves.toMatchObject({ page: 1 });
  });

  it('honours AbortSignal', async () => {
    const controller = new AbortController();
    const promise = getProducts({ signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toThrow();
  });
});
