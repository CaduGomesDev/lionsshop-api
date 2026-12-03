import type { Clock, Mailer } from '../../../shared/application/ports';
import { NotFoundError } from '../../../shared/domain/errors';
import type { ProductRepository } from '../../catalog/domain/product-repository';
import type { CustomerRepository } from '../../customers/domain/customer-repository';
import type { OrderRepository } from '../domain/order-repository';

export class CancelOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly products: ProductRepository,
    private readonly customers: CustomerRepository,
    private readonly mailer: Mailer,
    private readonly clock: Clock,
  ) {}

  async execute(orderId: string) {
    const order = await this.orders.findById(orderId);
    if (!order) throw new NotFoundError('Pedido não encontrado');

    order.cancel(this.clock());

    for (const item of order.items) {
      const product = await this.products.findById(item.productId);
      if (!product) continue;
      product.restock(item.quantity);
      await this.products.save(product);
    }
    await this.orders.save(order);

    const customer = await this.customers.findById(order.customerId);
    if (customer) {
      await this.mailer.send(
        customer.email,
        'Pedido cancelado',
        `Olá ${customer.name}, seu pedido de R$ ${order.total} foi cancelado.`,
      );
    }
    return order;
  }
}
