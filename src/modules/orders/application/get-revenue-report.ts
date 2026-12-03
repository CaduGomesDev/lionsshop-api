import type { OrderRepository } from '../domain/order-repository';

export class GetRevenueReport {
  constructor(private readonly orders: OrderRepository) {}

  async execute() {
    const valid = (await this.orders.findAll()).filter((o) => o.countsAsRevenue);
    const revenue = valid.reduce((acc, o) => acc + o.total, 0);
    return { orders: valid.length, revenue: Math.round(revenue * 100) / 100 };
  }
}
