import type { OrderRepository } from '../domain/order-repository';

export class ListOrders {
  constructor(private readonly orders: OrderRepository) {}

  execute() {
    return this.orders.findAll();
  }
}
