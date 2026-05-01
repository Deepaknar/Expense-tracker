import dotenv from 'dotenv';
import { createApp } from './src/app.js';
import { connectDatabase, usingMongo } from './src/config/database.js';
import { seedMongoData } from './src/data/seedMongo.js';
import { seedMemoryStore } from './src/repositories/demoStore.js';

dotenv.config();

const port = process.env.PORT || 5000;

async function startServer() {
  await connectDatabase();

  if (usingMongo()) {
    await seedMongoData();
  } else {
    await seedMemoryStore();
  }

  const app = createApp();

  app.listen(port, () => {
    const mode = usingMongo() ? 'MongoDB' : 'in-memory demo';
    console.log(`Expense Tracker API running on http://localhost:${port} (${mode} mode)`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

