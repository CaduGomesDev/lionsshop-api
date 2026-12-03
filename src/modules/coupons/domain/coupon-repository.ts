import type { Coupon } from './coupon';

export interface CouponRepository {
  nextId(): string;
  findByCode(code: string): Promise<Coupon | null>;
  save(coupon: Coupon): Promise<void>;
}
