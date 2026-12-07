import { lazy, Suspense, useCallback, useState } from 'react';
import { Badge } from './components/ui/Badge';
import { Icon } from './components/ui/Icon';
import { SearchInput } from './components/ui/SearchInput';
import { Spinner } from './components/ui/Spinner';
import { ToastProvider, useToast } from './components/ui/Toast';
import { CartProvider, useCart } from './features/cart/CartContext';
import { ProductCatalog } from './features/products/ProductCatalog';
import type { Product } from './features/products/types';
import { QUANTITY } from './config/limits';
import { secondsUntil } from './lib/rateLimiter';

// The cart drawer is not needed until the cart is opened: load it on demand,
// and start fetching it as soon as the pointer or focus reaches the button.
const loadCartDrawer = () => import('./features/cart/CartDrawer');
const CartDrawer = lazy(loadCartDrawer);

export default function App() {
  return (
    <ToastProvider>
      <CartProvider>
        <Shop />
      </CartProvider>
    </ToastProvider>
  );
}

function Shop() {
  const cart = useCart();
  const toast = useToast();
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [drawerRequested, setDrawerRequested] = useState(false);

  const openCart = useCallback(() => {
    setDrawerRequested(true);
    setCartOpen(true);
  }, []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const prefetchCart = () => void loadCartDrawer();

  const { addItem } = cart;
  const { show } = toast;
  const handleAdd = useCallback(
    (product: Product, quantity: number): boolean => {
      const result = addItem(product, quantity);
      switch (result.status) {
        case 'added':
          show({
            title: 'Added to cart',
            message: result.capped
              ? `${result.quantity} × ${product.name} (limit is ${QUANTITY.max} per item)`
              : `${result.quantity} × ${product.name}`,
            action: { label: 'View cart', onClick: openCart },
          });
          return true;
        case 'at-max':
          show({
            tone: 'warning',
            title: 'Limit reached',
            message: `You already have ${QUANTITY.max} × ${product.name} in your cart.`,
          });
          return false;
        case 'rate-limited':
          show({
            tone: 'warning',
            title: 'Slow down',
            message: `Too many items added at once. Try again in ${secondsUntil(result.retryAfterMs)}s.`,
          });
          return false;
      }
    },
    [addItem, show, openCart],
  );

  const clearSearch = useCallback(() => {
    setSearchText('');
    setQuery('');
  }, []);

  const count = cart.totalQuantity;

  return (
    <>
      <header className="app-header">
        <div className="app-header__inner container">
          <h1 className="brand">Boutique Store</h1>
          <div className="app-header__search">
            <SearchInput value={searchText} onChange={setSearchText} onSearch={setQuery} />
          </div>
          <button
            type="button"
            className="cart-button"
            onClick={openCart}
            onPointerEnter={prefetchCart}
            onFocus={prefetchCart}
            aria-haspopup="dialog"
            aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}
            data-testid="cart-button"
          >
            <Icon name="cart" />
            <span>Cart</span>
            <Badge count={count} data-testid="cart-count" />
          </button>
        </div>
      </header>

      <main className="container">
        <ProductCatalog query={query} onAdd={handleAdd} onClearSearch={clearSearch} />
      </main>

      {drawerRequested && (
        <Suspense
          fallback={
            <div className="drawer-loading">
              <Spinner size={32} label="Opening cart…" />
            </div>
          }
        >
          <CartDrawer open={cartOpen} onClose={closeCart} />
        </Suspense>
      )}
    </>
  );
}
