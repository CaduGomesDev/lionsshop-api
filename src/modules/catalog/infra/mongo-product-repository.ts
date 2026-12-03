import type { Db, ObjectId } from 'mongodb';
import { newId, toObjectId } from '../../../shared/infra/mongo';
import { Product } from '../domain/product';
import type { ProductRepository } from '../domain/product-repository';

interface ProductDoc {
  _id: ObjectId;
  name: string;
  price: number;
  stock: number;
  createdAt: Date;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export class MongoProductRepository implements ProductRepository {
  constructor(private readonly db: Db) {}

  private get col() {
    return this.db.collection<ProductDoc>('products');
  }

  nextId() {
    return newId();
  }

  async findById(id: string) {
    const _id = toObjectId(id);
    const doc = _id && (await this.col.findOne({ _id }));
    return doc ? toDomain(doc) : null;
  }

  async search(nameContains?: string) {
    const filter = nameContains ? { name: { $regex: escapeRegex(nameContains), $options: 'i' } } : {};
    const docs = await this.col.find(filter).toArray();
    return docs.map(toDomain);
  }

  async save(p: Product) {
    const _id = toObjectId(p.id)!;
    await this.col.replaceOne(
      { _id },
      { name: p.name, price: p.price, stock: p.stock, createdAt: p.createdAt },
      { upsert: true },
    );
  }
}

function toDomain(doc: ProductDoc) {
  return Product.restore({
    id: doc._id.toHexString(),
    name: doc.name,
    price: doc.price,
    stock: doc.stock,
    createdAt: doc.createdAt,
  });
}
