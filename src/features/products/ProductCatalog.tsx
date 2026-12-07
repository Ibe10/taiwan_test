import { useCallback } from 'react';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Spinner } from '../../components/ui/Spinner';
import { useInfiniteScroll } from '../../lib/useInfiniteScroll';
import { ProductCard } from './ProductCard';
import type { Product } from './types';
import { useProducts } from './useProducts';
import './ProductCatalog.css';

export interface ProductCatalogProps {
  query: string;
  onAdd: (product: Product, quantity: number) => boolean;
  onClearSearch: () => void;
}

/** Product grid with loading, empty, error and rate-limit states plus infinite scroll. */
export function ProductCatalog({ query, onAdd, onClearSearch }: ProductCatalogProps) {
  const { items, total, hasMore, status, retryInSeconds, loadMore, retry } = useProducts(query);
  const sentinel = useInfiniteScroll(useCallback(() => loadMore(), [loadMore]), {
    enabled: status === 'ready' && hasMore,
  });

  const firstLoad = status === 'loading' || (status === 'rate-limited' && items.length === 0);

  return (
    <section aria-labelledby="catalog-heading" className="catalog">
      <div className="catalog__bar">
        <h2 id="catalog-heading" className="catalog__heading">
          {query ? `Results for “${query}”` : 'All products'}
        </h2>
        {status !== 'loading' && status !== 'error' && (
          <p className="catalog__count" aria-live="polite" data-testid="result-count">
            {total} {total === 1 ? 'product' : 'products'}
          </p>
        )}
      </div>

      {status === 'rate-limited' && (
        <EmptyState
          tone="warning"
          icon="alert"
          title="Too many searches"
          description={`Retrying automatically in ${retryInSeconds || 1}s…`}
          data-testid="products-rate-limited"
        />
      )}

      {status === 'loading' && (
        <div className="catalog__loading" data-testid="products-loading">
          <Spinner size={32} label="Loading products…" />
        </div>
      )}

      {status === 'error' && (
        <EmptyState
          icon="alert"
          title="Products could not be loaded"
          description="Check your connection and try again."
          action={<Button onClick={retry}>Try again</Button>}
          data-testid="products-error"
        />
      )}

      {status === 'ready' && items.length === 0 && (
        <EmptyState
          icon="search"
          title={`No products match “${query}”`}
          description="Try a different word, or clear the search to see everything."
          action={
            <Button variant="secondary" onClick={onClearSearch} data-testid="clear-search">
              Clear search
            </Button>
          }
          data-testid="products-empty"
        />
      )}

      {!firstLoad && items.length > 0 && (
        <>
          <ul className="catalog__grid" data-testid="product-grid">
            {items.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} onAdd={onAdd} />
              </li>
            ))}
          </ul>

          {hasMore && (
            <div ref={sentinel} className="catalog__more" data-testid="load-more-area">
              {status === 'loading-more' ? (
                <Spinner label="Loading more products…" />
              ) : (
                status === 'ready' && (
                  <Button variant="secondary" onClick={loadMore} data-testid="load-more">
                    Load more
                  </Button>
                )
              )}
            </div>
          )}
          {!hasMore && items.length > 0 && <p className="catalog__end">You’ve seen everything.</p>}
        </>
      )}
    </section>
  );
}
