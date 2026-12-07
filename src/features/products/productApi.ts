import { LATENCY_MS, PAGE_SIZE, RATE_LIMITS } from '../../config/limits';
import { assertWithinLimit, createRateLimiter } from '../../lib/rateLimiter';
import { sleep } from '../../lib/sleep';
import { CATALOG } from './catalog';
import type { Product, ProductPage } from './types';

export interface GetProductsParams {
  page?: number;
  pageSize?: number;
  query?: string;
  signal?: AbortSignal;
}

const limiter = createRateLimiter(RATE_LIMITS.products);

/** Case-insensitive substring match on the product name; blank matches all. */
export function filterProducts(products: readonly Product[], query: string): Product[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [...products];
  return products.filter((product) => product.name.toLocaleLowerCase().includes(needle));
}

/**
 * Mock of `GET /products?page=&pageSize=&q=`. Rate limited like a real
 * endpoint: throws `RateLimitError` (429) when called too often.
 */
export async function getProducts({
  page = 1,
  pageSize = PAGE_SIZE,
  query = '',
  signal,
}: GetProductsParams = {}): Promise<ProductPage> {
  assertWithinLimit(limiter, 'Too many product requests');
  await sleep(LATENCY_MS.products, signal);

  const matches = filterProducts(CATALOG, query);
  const start = (page - 1) * pageSize;
  return {
    items: matches.slice(start, start + pageSize),
    page,
    total: matches.length,
    hasMore: start + pageSize < matches.length,
  };
}

/** Test helper. */
export function resetProductRateLimit(): void {
  limiter.reset();
}
