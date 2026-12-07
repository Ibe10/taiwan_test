import { useEffect, useRef, useState } from 'react';

interface Options {
  /** False while a page is loading or when there is nothing more to load. */
  enabled: boolean;
  /** Start loading this far before the sentinel reaches the viewport. */
  rootMargin?: string;
}

/**
 * Calls `onLoadMore` when the sentinel element scrolls into view. Returns a
 * callback ref for that sentinel. The observer is recreated whenever
 * `enabled` flips back on, so a sentinel that is still visible after a page
 * loads triggers the next page too.
 */
export function useInfiniteScroll(onLoadMore: () => void, { enabled, rootMargin = '300px' }: Options) {
  const [node, setNode] = useState<Element | null>(null);
  const callback = useRef(onLoadMore);

  useEffect(() => {
    callback.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    if (!enabled || !node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) callback.current();
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, node, rootMargin]);

  return setNode;
}
