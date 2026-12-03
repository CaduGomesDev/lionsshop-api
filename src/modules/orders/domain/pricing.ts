export const VIP_DISCOUNT_PERCENT = 5;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calculateTotal(subtotal: number, opts: { couponPercent?: number; vip: boolean }) {
  let total = subtotal;
  if (opts.couponPercent) total -= (total * opts.couponPercent) / 100;
  if (opts.vip) total -= (total * VIP_DISCOUNT_PERCENT) / 100;
  return round2(total);
}
