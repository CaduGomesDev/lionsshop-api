import { MongoClient, ObjectId } from 'mongodb';

export async function connectMongo(url: string, dbName: string) {
  const client = await MongoClient.connect(url);
  return { client, db: client.db(dbName) };
}

export function toObjectId(id: string): ObjectId | null {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id.toLowerCase() ? new ObjectId(id) : null;
}

export const newId = () => new ObjectId().toHexString();
