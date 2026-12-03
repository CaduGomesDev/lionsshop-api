import type { Clock } from '../../../shared/application/ports';
import { ConflictError } from '../../../shared/domain/errors';
import { Customer } from '../domain/customer';
import type { CustomerRepository } from '../domain/customer-repository';

export class RegisterCustomer {
  constructor(
    private readonly customers: CustomerRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: { name?: unknown; email?: unknown; vip?: unknown }) {
    const customer = Customer.create({ ...input, id: this.customers.nextId(), createdAt: this.clock() });
    if (await this.customers.findByEmail(customer.email)) {
      throw new ConflictError('Já existe um cliente com este e-mail');
    }
    await this.customers.save(customer);
    return customer;
  }
}
