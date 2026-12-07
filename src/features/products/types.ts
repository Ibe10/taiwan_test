export interface Product {
  id: number;
  name: string;
  /** Price in New Taiwan dollars (whole numbers). */
  price: number;
  image: string;
}

export interface ProductPage {
  items: Product[];
  page: number;
  total: number;
  hasMore: boolean;
}
