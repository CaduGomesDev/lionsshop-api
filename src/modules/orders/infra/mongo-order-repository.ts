import type { Db, ObjectId } from 'mongodb';
import { newId, toObjectId } from '../../../shared/infra/mongo';
import { Order } from '../domain/order';
import type { OrderStatus } from '../domain/order-status';
import type { OrderRepository } from '../domain/order-repository';

const STATUS_TO_DB: Record<OrderStatus, number> = { PENDENTE: 1, ENVIADO: 2, CANCELADO: 3 };
const STATUS_FROM_DB: Record<number, OrderStatus> = { 1: 'PENDENTE', 2: 'ENVIADO', 3: 'CANCELADO' };

interface OrderDoc {
  _id: ObjectId;
  customerId: ObjectId;
  items: { productId: ObjectId; name: string; price: number; quantity: number }[];
  coupon: string | null;
  total: number;
  status: number;
  createdAt: Date;
  shippedAt?: Date;
  cancelledAt?: Date;
}

export class MongoOrderRepository implements OrderRepository {
  constructor(private readonly db: Db) {}

  private get col() {
    return this.db.collection<OrderDoc>('orders');
  }

  nextId() {
    return newId();
  }

  async findById(id: string) {
    const _id = toObjectId(id);
    const doc = _id && (await this.col.findOne({ _id }));
    return doc ? toDomain(doc) : null;
  }

  async findAll() {
    return (await this.col.find({}).sort({ createdAt: -1, _id: -1 }).toArray()).map(toDomain);
  }

  async findByCustomer(customerId: string) {
    const id = toObjectId(customerId);
    if (!id) return [];
    return (await this.col.find({ customerId: id }).sort({ createdAt: -1, _id: -1 }).toArray()).map(toDomain);
  }

  async hasCustomerUsedCoupon(customerId: string, couponCode: string) {
    const id = toObjectId(customerId);
    if (!id) return false;
    const found = await this.col.findOne({ customerId: id, coupon: couponCode, status: { $ne: STATUS_TO_DB.CANCELADO } });
    return found !== null;
  }

  async save(o: Order) {
    const doc: Omit<OrderDoc, '_id'> = {
      customerId: toObjectId(o.customerId)!,
      items: o.items.map((i) => ({ ...i, productId: toObjectId(i.productId)! })),
      coupon: o.coupon,
      total: o.total,
      status: STATUS_TO_DB[o.status],
      createdAt: o.createdAt,
    };
    if (o.shippedAt) doc.shippedAt = o.shippedAt;
    if (o.cancelledAt) doc.cancelledAt = o.cancelledAt;
    await this.col.replaceOne({ _id: toObjectId(o.id)! }, doc, { upsert: true });
  }
}

function toDomain(doc: OrderDoc) {
  return Order.restore({
    id: doc._id.toHexString(),
    customerId: doc.customerId.toHexString(),
    items: doc.items.map((i) => ({ ...i, productId: i.productId.toHexString() })),
    coupon: doc.coupon ?? null,
    total: doc.total,
    status: STATUS_FROM_DB[doc.status],
    createdAt: doc.createdAt,
    shippedAt: doc.shippedAt,
    cancelledAt: doc.cancelledAt,
  });
}
