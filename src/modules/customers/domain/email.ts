import { BusinessRuleError } from '../../../shared/domain/errors';

export class Email {
  private constructor(readonly value: string) {}

  static create(raw: unknown) {
    if (typeof raw !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw.trim())) {
      throw new BusinessRuleError('E-mail inválido');
    }
    return new Email(raw.trim().toLowerCase());
  }

  toString() {
    return this.value;
  }
}
