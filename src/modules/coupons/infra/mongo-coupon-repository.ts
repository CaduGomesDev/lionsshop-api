import type { Db, ObjectId } from 'mongodb';
import { newId, toObjectId } from '../../../shared/infra/mongo';
import { Coupon } from '../domain/coupon';
import type { CouponRepository } from '../domain/coupon-repository';

interface CouponDoc {
  _id: ObjectId;
  code: string;
  discountPercent: number;
  expiresAt: Date;
  createdAt: Date;
}

export class MongoCouponRepository implements CouponRepository {
  constructor(private readonly db: Db) {}

  private get col() {
    return this.db.collection<CouponDoc>('coupons');
  }

  nextId() {
    return newId();
  }

  async findByCode(code: string) {
    const doc = await this.col.findOne({ code: Coupon.normalize(code) });
    return doc
      ? Coupon.restore({
          id: doc._id.toHexString(),
          code: doc.code,
          discountPercent: doc.discountPercent,
          expiresAt: doc.expiresAt,
          createdAt: doc.createdAt,
        })
      : null;
  }

  async save(c: Coupon) {
    await this.col.replaceOne(
      { _id: toObjectId(c.id)! },
      { code: c.code, discountPercent: c.discountPercent, expiresAt: c.expiresAt, createdAt: c.createdAt },
      { upsert: true },
    );
  }
}
