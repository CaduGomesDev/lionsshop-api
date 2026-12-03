import { BusinessRuleError } from '../../../shared/domain/errors';

export interface CouponProps {
  id: string;
  code: string;
  discountPercent: number;
  expiresAt: Date;
  createdAt: Date;
}

export class Coupon {
  private constructor(private readonly props: CouponProps) {}

  static create(input: { id: string; code?: unknown; discountPercent?: unknown; expiresAt?: unknown; createdAt: Date }) {
    if (typeof input.code !== 'string' || !input.code.trim()) {
      throw new BusinessRuleError('Código do cupom é obrigatório');
    }
    const pct = input.discountPercent;
    if (typeof pct !== 'number' || !(pct > 0 && pct <= 100)) {
      throw new BusinessRuleError('Percentual de desconto deve ser maior que 0 e no máximo 100');
    }
    const expiresAt = new Date(input.expiresAt as string);
    if (!input.expiresAt || Number.isNaN(expiresAt.getTime())) {
      throw new BusinessRuleError('Data de validade inválida');
    }
    if (expiresAt <= input.createdAt) {
      throw new BusinessRuleError('A validade precisa ser uma data futura');
    }
    return new Coupon({
      id: input.id,
      code: Coupon.normalize(input.code),
      discountPercent: pct,
      expiresAt,
      createdAt: input.createdAt,
    });
  }

  static restore(props: CouponProps) {
    return new Coupon({ ...props });
  }

  static normalize(code: string) {
    return code.trim().toUpperCase();
  }

  get id() { return this.props.id; }
  get code() { return this.props.code; }
  get discountPercent() { return this.props.discountPercent; }
  get expiresAt() { return this.props.expiresAt; }
  get createdAt() { return this.props.createdAt; }

  isValidAt(date: Date) {
    return date <= this.props.expiresAt;
  }
}
