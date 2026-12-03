import type { Clock, Mailer } from '../../../shared/application/ports';
import { NotFoundError } from '../../../shared/domain/errors';
import type { CustomerRepository } from '../../customers/domain/customer-repository';
import type { OrderRepository } from '../domain/order-repository';

export class ShipOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly customers: CustomerRepository,
    private readonly mailer: Mailer,
    private readonly clock: Clock,
  ) {}

  async execute(orderId: string) {
    const order = await this.orders.findById(orderId);
    if (!order) throw new NotFoundError('Pedido não encontrado');

    order.ship(this.clock());
    await this.orders.save(order);

    const customer = await this.customers.findById(order.customerId);
    if (customer) {
      await this.mailer.send(customer.email, 'Pedido enviado!', `Olá ${customer.name}, seu pedido saiu para entrega.`);
    }
    return order;
  }
}
