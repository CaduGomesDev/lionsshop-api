import type { Clock } from '../../../shared/application/ports';
import { ConflictError } from '../../../shared/domain/errors';
import { Coupon } from '../domain/coupon';
import type { CouponRepository } from '../domain/coupon-repository';

export class CreateCoupon {
  constructor(
    private readonly coupons: CouponRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: { code?: unknown; discountPercent?: unknown; expiresAt?: unknown }) {
    const coupon = Coupon.create({ ...input, id: this.coupons.nextId(), createdAt: this.clock() });
    if (await this.coupons.findByCode(coupon.code)) {
      throw new ConflictError('Já existe um cupom com este código');
    }
    await this.coupons.save(coupon);
    return coupon;
  }
}
