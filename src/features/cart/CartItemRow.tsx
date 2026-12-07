import { memo } from 'react';
import { IconButton } from '../../components/ui/IconButton';
import { LazyImage } from '../../components/ui/LazyImage';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import { formatPrice } from '../../lib/formatPrice';
import { lineTotal } from './selectors';
import type { CartLine } from './types';

export interface CartItemRowProps {
  line: CartLine;
  onQuantityChange: (productId: number, quantity: number) => void;
  /** Asks for confirmation; used by the trash button and by "−" at 1. */
  onRequestRemove: (line: CartLine) => void;
}

export const CartItemRow = memo(function CartItemRow({ line, onQuantityChange, onRequestRemove }: CartItemRowProps) {
  const { product, quantity } = line;

  return (
    <li className="cart-row" data-testid="cart-item" data-product-id={product.id}>
      <LazyImage src={product.image} alt="" aspectRatio="1 / 1" className="cart-row__image" />
      <div className="cart-row__body">
        <div className="cart-row__top">
          <p className="cart-row__name">{product.name}</p>
          <IconButton
            icon="trash"
            size="sm"
            aria-label={`Remove ${product.name}`}
            onClick={() => onRequestRemove(line)}
            data-testid="remove-item"
          />
        </div>
        <p className="cart-row__unit">{formatPrice(product.price)} each</p>
        <div className="cart-row__bottom">
          <QuantityStepper
            value={quantity}
            onChange={(next) => onQuantityChange(product.id, next)}
            onDecrementBelowMin={() => onRequestRemove(line)}
            label={`Quantity of ${product.name}`}
            data-testid="cart-quantity"
          />
          <span className="cart-row__total" data-testid="line-total">
            {formatPrice(lineTotal(line))}
          </span>
        </div>
      </div>
    </li>
  );
});
