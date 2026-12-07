import { assertWithinLimit, createRateLimiter, RateLimitError, secondsUntil } from './rateLimiter';

function clock(start = 0) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

describe('createRateLimiter', () => {
  it('allows up to `limit` calls inside the window', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 3, windowMs: 1000, now: c.now });
    expect(limiter.tryAcquire()).toEqual({ ok: true, remaining: 2 });
    expect(limiter.tryAcquire()).toEqual({ ok: true, remaining: 1 });
    expect(limiter.tryAcquire()).toEqual({ ok: true, remaining: 0 });
    expect(limiter.tryAcquire()).toEqual({ ok: false, retryAfterMs: 1000 });
  });

  it('reports the time until the oldest call leaves the window', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: c.now });
    limiter.tryAcquire();
    c.advance(300);
    limiter.tryAcquire();
    c.advance(200);
    expect(limiter.tryAcquire()).toEqual({ ok: false, retryAfterMs: 500 });
  });

  it('slides: a slot frees up exactly when the oldest call expires', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: c.now });
    limiter.tryAcquire();
    c.advance(999);
    expect(limiter.tryAcquire().ok).toBe(false);
    c.advance(1);
    expect(limiter.tryAcquire().ok).toBe(true);
  });

  it('does not record rejected calls, so spamming does not extend the wait', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: c.now });
    limiter.tryAcquire();
    for (let i = 0; i < 10; i++) {
      c.advance(50);
      limiter.tryAcquire();
    }
    c.advance(500);
    expect(limiter.tryAcquire().ok).toBe(true);
  });

  it('reset clears the history', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
    limiter.tryAcquire();
    limiter.reset();
    expect(limiter.tryAcquire().ok).toBe(true);
  });

  it('rejects nonsense options', () => {
    expect(() => createRateLimiter({ limit: 0, windowMs: 1000 })).toThrow(RangeError);
    expect(() => createRateLimiter({ limit: 1, windowMs: 0 })).toThrow(RangeError);
  });
});

describe('assertWithinLimit', () => {
  it('throws a 429-style RateLimitError with retryAfterMs', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 1, windowMs: 2000, now: c.now });
    assertWithinLimit(limiter);
    try {
      assertWithinLimit(limiter, 'nope');
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(RateLimitError);
      expect(error).toMatchObject({ status: 429, retryAfterMs: 2000, message: 'nope' });
    }
  });
});

it('secondsUntil rounds up and never shows 0', () => {
  expect(secondsUntil(1)).toBe(1);
  expect(secondsUntil(1001)).toBe(2);
  expect(secondsUntil(0)).toBe(1);
});
