import { BusinessRuleError } from '../../../shared/domain/errors';
import type { OrderStatus } from './order-status';
import { calculateTotal } from './pricing';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderProps {
  id: string;
  customerId: string;
  items: OrderItem[];
  coupon: string | null;
  total: number;
  status: OrderStatus;
  createdAt: Date;
  shippedAt?: Date;
  cancelledAt?: Date;
}

export class Order {
  private constructor(private readonly props: OrderProps) {}

  static place(input: {
    id: string;
    customerId: string;
    items: OrderItem[];
    coupon?: { code: string; discountPercent: number } | null;
    customerIsVip: boolean;
    createdAt: Date;
  }) {
    if (input.items.length === 0) throw new BusinessRuleError('Pedido vazio');
    for (const item of input.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new BusinessRuleError('Quantidade inválida');
      }
    }
    const subtotal = Order.sum(input.items);
    return new Order({
      id: input.id,
      customerId: input.customerId,
      items: input.items.map((i) => ({ ...i })),
      coupon: input.coupon?.code ?? null,
      total: calculateTotal(subtotal, { couponPercent: input.coupon?.discountPercent, vip: input.customerIsVip }),
      status: 'PENDENTE',
      createdAt: input.createdAt,
    });
  }

  static restore(props: OrderProps) {
    return new Order({ ...props, items: props.items.map((i) => ({ ...i })) });
  }

  private static sum(items: OrderItem[]) {
    return items.reduce((acc, i) => acc + i.price * i.quantity, 0);
  }

  get id() { return this.props.id; }
  get customerId() { return this.props.customerId; }
  get items(): readonly OrderItem[] { return this.props.items; }
  get coupon() { return this.props.coupon; }
  get total() { return this.props.total; }
  get status() { return this.props.status; }
  get createdAt() { return this.props.createdAt; }
  get shippedAt() { return this.props.shippedAt; }
  get cancelledAt() { return this.props.cancelledAt; }

  get subtotal() {
    return Math.round(Order.sum(this.props.items) * 100) / 100;
  }

  get isPending() {
    return this.props.status === 'PENDENTE';
  }

  get countsAsRevenue() {
    return this.props.status !== 'CANCELADO';
  }

  ship(at: Date) {
    if (!this.isPending) throw new BusinessRuleError('Só pedidos pendentes podem ser enviados');
    this.props.status = 'ENVIADO';
    this.props.shippedAt = at;
  }

  cancel(at: Date) {
    if (!this.isPending) throw new BusinessRuleError('Só pedidos pendentes podem ser cancelados');
    this.props.status = 'CANCELADO';
    this.props.cancelledAt = at;
  }
}
