import { NotFoundError } from '../../../shared/domain/errors';
import type { OrderRepository } from '../domain/order-repository';

export class GetOrder {
  constructor(private readonly orders: OrderRepository) {}

  async execute(id: string) {
    const order = await this.orders.findById(id);
    if (!order) throw new NotFoundError('Pedido não encontrado');
    return order;
  }
}
