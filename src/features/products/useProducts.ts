import { useCallback, useEffect, useReducer, useRef } from 'react';
import { isRateLimitError } from '../../lib/rateLimiter';
import { useCountdown } from '../../lib/useCountdown';
import { isAbortError } from '../../lib/sleep';
import { getProducts } from './productApi';
import type { Product, ProductPage } from './types';

export type ProductsStatus = 'loading' | 'ready' | 'loading-more' | 'error' | 'rate-limited';

interface State {
  items: Product[];
  page: number;
  total: number;
  hasMore: boolean;
  status: ProductsStatus;
  /** Epoch ms when a rate-limited request is retried automatically. */
  retryAt: number | null;
  /** Page that failed, so retry knows what to fetch. */
  failedPage: number | null;
}

type Action =
  | { type: 'request'; page: number }
  | { type: 'success'; result: ProductPage }
  | { type: 'error'; page: number }
  | { type: 'rate-limited'; page: number; retryAt: number };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'request':
      return {
        ...state,
        status: action.page === 1 ? 'loading' : 'loading-more',
        retryAt: null,
        failedPage: null,
      };
    case 'success': {
      const { result } = action;
      return {
        ...state,
        items: result.page === 1 ? result.items : [...state.items, ...result.items],
        page: result.page,
        total: result.total,
        hasMore: result.hasMore,
        status: 'ready',
      };
    }
    case 'error':
      return { ...state, status: 'error', failedPage: action.page };
    case 'rate-limited':
      return { ...state, status: 'rate-limited', failedPage: action.page, retryAt: action.retryAt };
  }
}

function initialState(): State {
  return { items: [], page: 0, total: 0, hasMore: false, status: 'loading', retryAt: null, failedPage: null };
}

/**
 * Paginated product list for a search query. Pages are appended by
 * `loadMore`; a new query starts again from page 1 and cancels requests that
 * are still in flight. When the API answers 429 it waits `retryAfterMs` and
 * retries by itself.
 */
export function useProducts(query: string) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const controller = useRef<AbortController | null>(null);
  const { seconds: retryInSeconds, start: startCountdown } = useCountdown();

  const fetchPage = useCallback(
    async (page: number) => {
      controller.current?.abort();
      const current = new AbortController();
      controller.current = current;
      dispatch({ type: 'request', page });
      try {
        const result = await getProducts({ page, query, signal: current.signal });
        if (!current.signal.aborted) dispatch({ type: 'success', result });
      } catch (error) {
        if (isAbortError(error) || current.signal.aborted) return;
        if (isRateLimitError(error)) {
          startCountdown(error.retryAfterMs);
          dispatch({ type: 'rate-limited', page, retryAt: Date.now() + error.retryAfterMs });
        } else {
          dispatch({ type: 'error', page });
        }
      }
    },
    [query, startCountdown],
  );

  // New query → first page. The fetch is started from a microtask so that no
  // state is set synchronously inside the effect body.
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void fetchPage(1);
    });
    return () => {
      cancelled = true;
      controller.current?.abort();
    };
  }, [fetchPage]);

  // 429 → retry when the server says it is allowed again.
  useEffect(() => {
    if (state.status !== 'rate-limited' || state.retryAt === null || state.failedPage === null) return;
    const page = state.failedPage;
    const timer = window.setTimeout(() => void fetchPage(page), Math.max(0, state.retryAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [state.status, state.retryAt, state.failedPage, fetchPage]);

  const loadMore = useCallback(() => {
    if (state.status === 'ready' && state.hasMore) void fetchPage(state.page + 1);
  }, [state.status, state.hasMore, state.page, fetchPage]);

  const retry = useCallback(() => {
    void fetchPage(state.failedPage ?? 1);
  }, [state.failedPage, fetchPage]);

  return { ...state, retryInSeconds, loadMore, retry };
}
