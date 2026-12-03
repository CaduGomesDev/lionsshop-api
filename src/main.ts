import dotenv from 'dotenv';
import { createApp } from './app';
import { buildContainer } from './container';
import { connectMongo } from './shared/infra/mongo';

dotenv.config({ quiet: true });

async function main() {
  const { db } = await connectMongo(
    process.env.MONGO_URL || 'mongodb://localhost:27017',
    process.env.DB_NAME || 'lionsshop',
  );
  const port = Number(process.env.PORT) || 3000;
  createApp(buildContainer(db)).listen(port, () => {
    console.log(`LionsShop API rodando em http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error('Não foi possível iniciar a API:', err);
  process.exit(1);
});
