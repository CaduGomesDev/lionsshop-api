import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../../src/app';
import { buildContainer } from '../../src/container';
import { connectMongo } from '../../src/shared/infra/mongo';
import type { Clock, Mailer } from '../../src/shared/application/ports';

export async function startTestApp(opts: { clock?: Clock } = {}) {
  const mongo = await MongoMemoryServer.create();
  const { client, db } = await connectMongo(mongo.getUri(), 'lionsshop_test');

  const emails: { to: string; subject: string }[] = [];
  const mailer: Mailer = { send: async (to, subject) => void emails.push({ to, subject }) };

  return {
    app: createApp(buildContainer(db, { mailer, clock: opts.clock })),
    db,
    emails,
    async reset() {
      emails.length = 0;
      for (const c of await db.collections()) await c.deleteMany({});
    },
    async stop() {
      await client.close();
      await mongo.stop();
    },
  };
}
