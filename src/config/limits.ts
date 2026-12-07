/**
 * Every tunable number in one place. Rate limits are enforced on the client
 * because this demo has no backend; the API modules throw `RateLimitError`
 * exactly the way a real server would answer 429, so the UI is ready for one.
 */
export const QUANTITY = { min: 1, max: 99 } as const;

export const PAGE_SIZE = 8;

export const SEARCH_DEBOUNCE_MS = 250;

export const TOAST_DURATION_MS = 3000;

export const RATE_LIMITS = {
  /** Product list + search requests. */
  products: { limit: 10, windowMs: 10_000 },
  /** "Add to cart" clicks, per browser tab. */
  addToCart: { limit: 8, windowMs: 5_000 },
  /** Checkout attempts. */
  checkout: { limit: 3, windowMs: 60_000 },
} as const;

/** Simulated network latency of the mock API. */
export const LATENCY_MS = { products: 600, checkout: 1000 } as const;
