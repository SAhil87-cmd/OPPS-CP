
export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  imageUrl: string;
  attributes: { [key: string]: string };
}

export interface User {
  id: string;
  name: string;
  ratings: { [productId: string]: number }; // productId -> rating (1-5)
}

export interface CartItem {
    product: Product;
    quantity: number;
}

export enum RecommendationStrategy {
    CONTENT_BASED = 'content-based',
    COLLABORATIVE_FILTERING = 'collaborative-filtering',
}
