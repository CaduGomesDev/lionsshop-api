import { Router } from 'express';
import type { CreateCoupon } from '../application/create-coupon';

export function couponRoutes(uc: { createCoupon: CreateCoupon }) {
  const router = Router();

  router.post('/coupons', async (req, res) => {
    const c = await uc.createCoupon.execute(req.body ?? {});
    res.status(201).json({ id: c.id, code: c.code, discountPercent: c.discountPercent, expiresAt: c.expiresAt });
  });

  return router;
}
