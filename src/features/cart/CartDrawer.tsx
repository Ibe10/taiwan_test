import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Drawer } from '../../components/ui/Drawer';
import { EmptyState } from '../../components/ui/EmptyState';
import { Spinner } from '../../components/ui/Spinner';
import { formatPrice } from '../../lib/formatPrice';
import { isRateLimitError } from '../../lib/rateLimiter';
import { useCountdown } from '../../lib/useCountdown';
import { useCart } from './CartContext';
import { CartItemRow } from './CartItemRow';
import { placeOrder } from './orderApi';
import type { CartLine, Order } from './types';
import './CartDrawer.css';

// Dialogs and the success view are only needed after the user acts, so they
// are split into their own chunks. They are prefetched once the drawer opens.
const loadConfirmDialog = () => import('../../components/ui/ConfirmDialog');
const ConfirmDialog = lazy(() => loadConfirmDialog().then((m) => ({ default: m.ConfirmDialog })));
const loadCheckoutSuccess = () => import('./CheckoutSuccess');
const CheckoutSuccess = lazy(loadCheckoutSuccess);

export interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

/** Default export so the app can `React.lazy` it. */
export default function CartDrawer({ open, onClose }: CartDrawerProps) {
  const cart = useCart();
  const [pendingRemove, setPendingRemove] = useState<CartLine | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const cooldown = useCountdown();

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      void loadConfirmDialog();
      void loadCheckoutSuccess();
    }, 300);
    return () => window.clearTimeout(id);
  }, [open]);

  const close = () => {
    setOrder(null);
    onClose();
  };

  const requestRemove = useCallback((line: CartLine) => setPendingRemove(line), []);

  const confirmRemove = () => {
    if (pendingRemove) cart.removeItem(pendingRemove.product.id);
    setPendingRemove(null);
  };

  const openCheckout = () => {
    setCheckoutError(null);
    setCheckoutOpen(true);
  };

  const confirmCheckout = async () => {
    setPlacing(true);
    setCheckoutError(null);
    try {
      const placed = await placeOrder(cart.lines);
      cart.clear();
      setOrder(placed);
      setCheckoutOpen(false);
    } catch (error) {
      if (isRateLimitError(error)) cooldown.start(error.retryAfterMs);
      else setCheckoutError('Something went wrong while placing your order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  const title = order ? 'Checkout complete' : `Your cart (${cart.totalQuantity})`;
  const empty = cart.lines.length === 0;

  return (
    <>
      <Drawer
        open={open}
        onClose={close}
        title={<span data-testid="cart-title">{title}</span>}
        data-testid="cart-drawer"
        footer={
          !order && (
            <>
              <dl className="cart-summary">
                <div>
                  <dt>Items</dt>
                  <dd data-testid="cart-total-quantity">{cart.totalQuantity}</dd>
                </div>
                <div className="cart-summary__total">
                  <dt>Total</dt>
                  <dd data-testid="cart-total-price">{formatPrice(cart.totalPrice)}</dd>
                </div>
              </dl>
              <Button size="lg" block onClick={openCheckout} disabled={empty} data-testid="checkout">
                Checkout
              </Button>
            </>
          )
        }
      >
        {order ? (
          <Suspense fallback={<Spinner />}>
            <CheckoutSuccess order={order} onContinue={close} />
          </Suspense>
        ) : empty ? (
          <EmptyState
            icon="cart"
            title="Your cart is empty"
            description="Add something you like and it will show up here."
            action={
              <Button variant="secondary" onClick={close}>
                Continue shopping
              </Button>
            }
            data-testid="cart-empty"
          />
        ) : (
          <ul className="cart-list">
            {cart.lines.map((line) => (
              <CartItemRow
                key={line.product.id}
                line={line}
                onQuantityChange={cart.setQuantity}
                onRequestRemove={requestRemove}
              />
            ))}
          </ul>
        )}
      </Drawer>

      {pendingRemove && (
        <Suspense fallback={null}>
          <ConfirmDialog
            open
            tone="danger"
            title="Remove item?"
            message={
              <p>
                Remove <strong>{pendingRemove.product.name}</strong> ({pendingRemove.quantity}×) from your cart?
              </p>
            }
            confirmLabel="Remove"
            onConfirm={confirmRemove}
            onCancel={() => setPendingRemove(null)}
            data-testid="remove-dialog"
          />
        </Suspense>
      )}

      {checkoutOpen && (
        <Suspense fallback={null}>
          <ConfirmDialog
            open
            title="Place your order?"
            message={
              <p>
                You are ordering <strong>{cart.totalQuantity}</strong> {cart.totalQuantity === 1 ? 'item' : 'items'} for a
                total of <strong>{formatPrice(cart.totalPrice)}</strong>.
              </p>
            }
            confirmLabel="Place order"
            busy={placing}
            confirmDisabled={cooldown.active}
            notice={
              cooldown.active
                ? `Too many checkout attempts. Try again in ${cooldown.seconds}s.`
                : checkoutError ?? undefined
            }
            onConfirm={() => void confirmCheckout()}
            onCancel={() => setCheckoutOpen(false)}
            data-testid="checkout-dialog"
          />
        </Suspense>
      )}
    </>
  );
}
