import { BusinessRuleError } from '../../../shared/domain/errors';
import { Email } from './email';

export interface CustomerProps {
  id: string;
  name: string;
  email: Email;
  vip: boolean;
  createdAt: Date;
}

export class Customer {
  private constructor(private readonly props: CustomerProps) {}

  static create(input: { id: string; name?: unknown; email?: unknown; vip?: unknown; createdAt: Date }) {
    if (typeof input.name !== 'string' || !input.name.trim() || !input.email) {
      throw new BusinessRuleError('Nome e e-mail são obrigatórios');
    }
    return new Customer({
      id: input.id,
      name: input.name.trim(),
      email: Email.create(input.email),
      vip: input.vip === true,
      createdAt: input.createdAt,
    });
  }

  static restore(props: Omit<CustomerProps, 'email'> & { email: string }) {
    return new Customer({ ...props, email: Email.create(props.email) });
  }

  get id() { return this.props.id; }
  get name() { return this.props.name; }
  get email() { return this.props.email.value; }
  get vip() { return this.props.vip; }
  get createdAt() { return this.props.createdAt; }

  rename(name: unknown) {
    if (typeof name !== 'string' || !name.trim()) throw new BusinessRuleError('Nome inválido');
    this.props.name = name.trim();
  }

  changeEmail(email: Email) {
    this.props.email = email;
  }
}
