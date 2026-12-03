import type { Db, ObjectId } from 'mongodb';
import { newId, toObjectId } from '../../../shared/infra/mongo';
import { Customer } from '../domain/customer';
import type { CustomerRepository } from '../domain/customer-repository';

interface CustomerDoc {
  _id: ObjectId;
  name: string;
  email: string;
  vip: boolean;
  createdAt: Date;
}

export class MongoCustomerRepository implements CustomerRepository {
  constructor(private readonly db: Db) {}

  private get col() {
    return this.db.collection<CustomerDoc>('customers');
  }

  nextId() {
    return newId();
  }

  async findById(id: string) {
    const _id = toObjectId(id);
    const doc = _id && (await this.col.findOne({ _id }));
    return doc ? toDomain(doc) : null;
  }

  async findByEmail(email: string) {
    const doc = await this.col.findOne({ email: email.toLowerCase() });
    return doc ? toDomain(doc) : null;
  }

  async save(c: Customer) {
    await this.col.replaceOne(
      { _id: toObjectId(c.id)! },
      { name: c.name, email: c.email, vip: c.vip, createdAt: c.createdAt },
      { upsert: true },
    );
  }
}

function toDomain(doc: CustomerDoc) {
  return Customer.restore({
    id: doc._id.toHexString(),
    name: doc.name,
    email: doc.email,
    vip: doc.vip === true,
    createdAt: doc.createdAt,
  });
}
