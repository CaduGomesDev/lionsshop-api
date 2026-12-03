import { BusinessRuleError, NotFoundError } from '../../../shared/domain/errors';
import type { ProductRepository } from '../domain/product-repository';

export class AdjustStock {
  constructor(private readonly products: ProductRepository) {}

  async execute(productId: string, quantity: unknown) {
    if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
      throw new BusinessRuleError('quantity deve ser um número inteiro');
    }
    const product = await this.products.findById(productId);
    if (!product) throw new NotFoundError('Produto não encontrado');

    product.adjustStock(quantity);
    await this.products.save(product);
    return product;
  }
}
