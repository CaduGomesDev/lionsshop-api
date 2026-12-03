import type { Product } from './product';

export interface ProductRepository {
  nextId(): string;
  findById(id: string): Promise<Product | null>;
  search(nameContains?: string): Promise<Product[]>;
  save(product: Product): Promise<void>;
}
