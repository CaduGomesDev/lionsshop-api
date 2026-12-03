import type { Customer } from './customer';

export interface CustomerRepository {
  nextId(): string;
  findById(id: string): Promise<Customer | null>;
  findByEmail(email: string): Promise<Customer | null>;
  save(customer: Customer): Promise<void>;
}
