import type { Clock } from '../../../shared/application/ports';
import { Product } from '../domain/product';
import type { ProductRepository } from '../domain/product-repository';

export class CreateProduct {
  constructor(
    private readonly products: ProductRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: { name?: unknown; price?: unknown; stock?: unknown }) {
    const product = Product.create({ ...input, id: this.products.nextId(), createdAt: this.clock() });
    await this.products.save(product);
    return product;
  }
}
