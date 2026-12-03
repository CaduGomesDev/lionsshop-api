import type { Clock, Mailer } from '../../../shared/application/ports';
import { BusinessRuleError, NotFoundError } from '../../../shared/domain/errors';
import type { ProductRepository } from '../../catalog/domain/product-repository';
import type { Product } from '../../catalog/domain/product';
import type { CouponRepository } from '../../coupons/domain/coupon-repository';
import type { CustomerRepository } from '../../customers/domain/customer-repository';
import { Order, type OrderItem } from '../domain/order';
import type { OrderRepository } from '../domain/order-repository';

export interface PlaceOrderInput {
  customerId?: unknown;
  items?: unknown;
  coupon?: unknown;
}

export class PlaceOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly customers: CustomerRepository,
    private readonly products: ProductRepository,
    private readonly coupons: CouponRepository,
    private readonly mailer: Mailer,
    private readonly clock: Clock,
  ) {}

  async execute(input: PlaceOrderInput) {
    if (!input.customerId || typeof input.customerId !== 'string') {
      throw new BusinessRuleError('customerId é obrigatório');
    }
    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw new BusinessRuleError('Pedido vazio');
    }

    const customer = await this.customers.findById(input.customerId);
    if (!customer) throw new NotFoundError('Cliente não encontrado');

    const touched = new Map<string, Product>();
    const items: OrderItem[] = [];
    for (const raw of input.items as { productId?: unknown; quantity?: unknown }[]) {
      const quantity = raw?.quantity;
      if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0) {
        throw new BusinessRuleError('Quantidade inválida');
      }
      const productId = String(raw.productId);
      const product = touched.get(productId) ?? (await this.products.findById(productId));
      if (!product) throw new NotFoundError(`Produto ${productId} não encontrado`);

      product.reserve(quantity);
      touched.set(product.id, product);
      items.push({ productId: product.id, name: product.name, price: product.price, quantity });
    }

    const now = this.clock();
    const coupon = input.coupon ? await this.validCoupon(String(input.coupon), customer.id, now) : null;

    const order = Order.place({
      id: this.orders.nextId(),
      customerId: customer.id,
      items,
      coupon,
      customerIsVip: customer.vip,
      createdAt: now,
    });

    for (const product of touched.values()) await this.products.save(product);
    await this.orders.save(order);

    await this.mailer.send(
      customer.email,
      'Pedido recebido!',
      `Olá ${customer.name}, recebemos seu pedido de R$ ${order.total}.`,
    );
    return order;
  }

  private async validCoupon(code: string, customerId: string, now: Date) {
    const coupon = await this.coupons.findByCode(code);
    if (!coupon) throw new BusinessRuleError('Cupom inválido');
    if (!coupon.isValidAt(now)) throw new BusinessRuleError('Cupom fora da validade');
    if (await this.orders.hasCustomerUsedCoupon(customerId, coupon.code)) {
      throw new BusinessRuleError('Este cliente já usou este cupom');
    }
    return coupon;
  }
}
