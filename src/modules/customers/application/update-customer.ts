import { ConflictError, NotFoundError } from '../../../shared/domain/errors';
import { Email } from '../domain/email';
import type { CustomerRepository } from '../domain/customer-repository';

export class UpdateCustomer {
  constructor(private readonly customers: CustomerRepository) {}

  async execute(id: string, input: { name?: unknown; email?: unknown }) {
    const email = input.email ? Email.create(input.email) : null;

    const customer = await this.customers.findById(id);
    if (!customer) throw new NotFoundError('Cliente não encontrado');

    if (input.name) customer.rename(input.name);
    if (email && email.value !== customer.email) {
      const owner = await this.customers.findByEmail(email.value);
      if (owner) throw new ConflictError('Já existe um cliente com este e-mail');
      customer.changeEmail(email);
    }

    await this.customers.save(customer);
    return customer;
  }
}
