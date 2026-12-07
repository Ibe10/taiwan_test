import type { Product } from '../products/types';

export interface CartLine {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  totalQuantity: number;
  totalPrice: number;
  placedAt: string;
}
