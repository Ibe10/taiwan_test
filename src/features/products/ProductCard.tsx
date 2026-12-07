import { memo, useState } from 'react';
import { QUANTITY } from '../../config/limits';
import { formatPrice } from '../../lib/formatPrice';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { LazyImage } from '../../components/ui/LazyImage';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import type { Product } from './types';
import './ProductCard.css';

export interface ProductCardProps {
  product: Product;
  /** Return false to keep the chosen quantity (e.g. the add was rejected). */
  onAdd: (product: Product, quantity: number) => boolean;
}

export const ProductCard = memo(function ProductCard({ product, onAdd }: ProductCardProps) {
  const [quantity, setQuantity] = useState<number>(QUANTITY.min);

  const handleAdd = () => {
    if (onAdd(product, quantity)) setQuantity(QUANTITY.min);
  };

  return (
    <article className="product-card" data-testid="product-card" data-product-id={product.id}>
      <LazyImage src={product.image} alt={product.name} />
      <h3 className="product-card__title">{product.name}</h3>
      <p className="product-card__price">{formatPrice(product.price)}</p>
      <div className="product-card__actions">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          label={`Quantity of ${product.name} to add`}
          size="sm"
          data-testid="card-quantity"
        />
        <Button onClick={handleAdd} icon={<Icon name="cart" size={18} />} block data-testid="add-to-cart">
          Add to cart
        </Button>
      </div>
    </article>
  );
});
