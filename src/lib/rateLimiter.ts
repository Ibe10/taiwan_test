export interface RateLimitOptions {
  /** Maximum number of calls allowed inside one window. */
  limit: number;
  /** Length of the sliding window in milliseconds. */
  windowMs: number;
  /** Clock, injectable for tests. */
  now?: () => number;
}

export type RateLimitResult =
  | { ok: true; remaining: number }
  | { ok: false; retryAfterMs: number };

export interface RateLimiter {
  /** Records a call if allowed; otherwise says how long to wait. */
  tryAcquire(): RateLimitResult;
  reset(): void;
}

/**
 * Sliding-window log limiter: keeps the timestamps of accepted calls and
 * allows a new one only while fewer than `limit` fall inside the window.
 * Rejected calls are not recorded, so hammering a button does not extend
 * the wait.
 */
export function createRateLimiter({ limit, windowMs, now = () => Date.now() }: RateLimitOptions): RateLimiter {
  if (limit < 1 || windowMs <= 0) throw new RangeError('limit must be >= 1 and windowMs > 0');
  let hits: number[] = [];

  return {
    tryAcquire() {
      const t = now();
      hits = hits.filter((hit) => t - hit < windowMs);
      if (hits.length >= limit) {
        const oldest = hits[0] ?? t;
        return { ok: false, retryAfterMs: Math.max(1, windowMs - (t - oldest)) };
      }
      hits.push(t);
      return { ok: true, remaining: limit - hits.length };
    },
    reset() {
      hits = [];
    },
  };
}

/** Thrown by API modules when a limiter rejects a call (HTTP 429 equivalent). */
export class RateLimitError extends Error {
  readonly status = 429;
  readonly retryAfterMs: number;

  constructor(retryAfterMs: number, message = 'Too many requests') {
    super(message);
    this.name = 'RateLimitError';
    this.retryAfterMs = retryAfterMs;
  }
}

export function isRateLimitError(error: unknown): error is RateLimitError {
  return error instanceof RateLimitError;
}

/** Throws `RateLimitError` when the limiter is exhausted. */
export function assertWithinLimit(limiter: RateLimiter, message?: string): void {
  const result = limiter.tryAcquire();
  if (!result.ok) throw new RateLimitError(result.retryAfterMs, message);
}

export function secondsUntil(retryAfterMs: number): number {
  return Math.max(1, Math.ceil(retryAfterMs / 1000));
}
