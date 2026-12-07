import { useCallback, useEffect, useState } from 'react';

/**
 * Whole-second countdown, started from an event handler or async callback
 * with `start(ms)` (e.g. a 429's `retryAfterMs`). `active` is true until it
 * reaches zero.
 */
export function useCountdown() {
  const [until, setUntil] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);

  const start = useCallback((ms: number) => {
    setUntil(Date.now() + ms);
    setSeconds(Math.max(1, Math.ceil(ms / 1000)));
  }, []);

  const cancel = useCallback(() => {
    setUntil(null);
    setSeconds(0);
  }, []);

  useEffect(() => {
    if (until === null) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) setUntil(null);
    }, 250);
    return () => window.clearInterval(id);
  }, [until]);

  return { seconds, active: seconds > 0, start, cancel };
}
