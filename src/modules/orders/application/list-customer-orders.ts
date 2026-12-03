import { NotFoundError } from '../../../shared/domain/errors';
import type { CustomerRepository } from '../../customers/domain/customer-repository';
import type { OrderRepository } from '../domain/order-repository';

export class ListCustomerOrders {
  constructor(
    private readonly orders: OrderRepository,
    private readonly customers: CustomerRepository,
  ) {}

  async execute(customerId: string) {
    const customer = await this.customers.findById(customerId);
    if (!customer) throw new NotFoundError('Cliente não encontrado');
    return this.orders.findByCustomer(customer.id);
  }
}
