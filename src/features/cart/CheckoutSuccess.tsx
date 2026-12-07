import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { formatPrice } from '../../lib/formatPrice';
import type { Order } from './types';

export interface CheckoutSuccessProps {
  order: Order;
  onContinue: () => void;
}

export default function CheckoutSuccess({ order, onContinue }: CheckoutSuccessProps) {
  return (
    <div className="checkout-success" data-testid="checkout-success" role="status">
      <span className="checkout-success__icon">
        <Icon name="check" size={32} />
      </span>
      <h3>Order placed</h3>
      <p>
        Thank you! Your order <strong data-testid="order-id">{order.id}</strong> for {order.totalQuantity}{' '}
        {order.totalQuantity === 1 ? 'item' : 'items'} ({formatPrice(order.totalPrice)}) has been received.
      </p>
      <Button onClick={onContinue} block data-testid="continue-shopping">
        Continue shopping
      </Button>
    </div>
  );
}
