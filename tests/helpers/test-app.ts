import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Db } from 'mongodb';
import type { Express } from 'express';

export async function startTestApp() {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGO_URL = mongo.getUri();
  process.env.DB_NAME = 'lionsshop_test';

  const { app, getDb } = await import('../../src/app');
  const db: Db = await getDb();

  return {
    app: app as Express,
    db,
    async reset() {
      for (const c of await db.collections()) await c.deleteMany({});
    },
    async stop() {
      await mongo.stop();
    },
  };
}
