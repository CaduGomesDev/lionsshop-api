import { NotFoundError } from '../../../shared/domain/errors';
import type { CustomerRepository } from '../domain/customer-repository';

export class GetCustomer {
  constructor(private readonly customers: CustomerRepository) {}

  async execute(id: string) {
    const customer = await this.customers.findById(id);
    if (!customer) throw new NotFoundError('Cliente não encontrado');
    return customer;
  }
}
