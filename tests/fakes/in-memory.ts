import type { Mailer } from '../../src/shared/application/ports';
import { Product } from '../../src/modules/catalog/domain/product';
import type { ProductRepository } from '../../src/modules/catalog/domain/product-repository';
import { Customer } from '../../src/modules/customers/domain/customer';
import type { CustomerRepository } from '../../src/modules/customers/domain/customer-repository';
import { Coupon } from '../../src/modules/coupons/domain/coupon';
import type { CouponRepository } from '../../src/modules/coupons/domain/coupon-repository';
import { Order } from '../../src/modules/orders/domain/order';
import type { OrderRepository } from '../../src/modules/orders/domain/order-repository';

let seq = 0;
const id = () => `id-${++seq}`;

export class InMemoryProducts implements ProductRepository {
  items = new Map<string, Product>();
  nextId = id;
  async findById(id: string) {
    const p = this.items.get(id);
    return p ? Product.restore({ id: p.id, name: p.name, price: p.price, stock: p.stock, createdAt: p.createdAt }) : null;
  }
  async search(q?: string) {
    return [...this.items.values()].filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));
  }
  async save(p: Product) {
    this.items.set(p.id, p);
  }
}

export class InMemoryCustomers implements CustomerRepository {
  items = new Map<string, Customer>();
  nextId = id;
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByEmail(email: string) {
    return [...this.items.values()].find((c) => c.email === email.toLowerCase()) ?? null;
  }
  async save(c: Customer) {
    this.items.set(c.id, c);
  }
}

export class InMemoryCoupons implements CouponRepository {
  items = new Map<string, Coupon>();
  nextId = id;
  async findByCode(code: string) {
    return this.items.get(Coupon.normalize(code)) ?? null;
  }
  async save(c: Coupon) {
    this.items.set(c.code, c);
  }
}

export class InMemoryOrders implements OrderRepository {
  items = new Map<string, Order>();
  nextId = id;
  private copy(o: Order) {
    return Order.restore({
      id: o.id, customerId: o.customerId, items: [...o.items], coupon: o.coupon, total: o.total,
      status: o.status, createdAt: o.createdAt, shippedAt: o.shippedAt, cancelledAt: o.cancelledAt,
    });
  }
  private sorted() {
    return [...this.items.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).map((o) => this.copy(o));
  }
  async findById(id: string) {
    const o = this.items.get(id);
    return o ? this.copy(o) : null;
  }
  async findAll() {
    return this.sorted();
  }
  async findByCustomer(customerId: string) {
    return this.sorted().filter((o) => o.customerId === customerId);
  }
  async hasCustomerUsedCoupon(customerId: string, code: string) {
    return [...this.items.values()].some((o) => o.customerId === customerId && o.coupon === code && o.status !== 'CANCELADO');
  }
  async save(o: Order) {
    this.items.set(o.id, this.copy(o));
  }
}

export class FakeMailer implements Mailer {
  sent: { to: string; subject: string; body: string }[] = [];
  async send(to: string, subject: string, body: string) {
    this.sent.push({ to, subject, body });
  }
}

export function fakeClock(start = '2026-12-01T12:00:00Z') {
  let now = new Date(start);
  const clock = () => new Date(now);
  clock.set = (d: string) => void (now = new Date(d));
  return clock;
}
