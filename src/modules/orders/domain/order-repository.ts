import type { Order } from './order';

export interface OrderRepository {
  nextId(): string;
  findById(id: string): Promise<Order | null>;
  findAll(): Promise<Order[]>;
  findByCustomer(customerId: string): Promise<Order[]>;
  hasCustomerUsedCoupon(customerId: string, couponCode: string): Promise<boolean>;
  save(order: Order): Promise<void>;
}
