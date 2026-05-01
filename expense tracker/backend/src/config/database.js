import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let mongoConnected = false;
let embeddedMongoServer = null;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..', '..');

export async function connectDatabase() {
  const mongoUri = await resolveMongoUri();

  if (!mongoUri) {
    console.warn('MONGO_URI not configured. Using in-memory demo data.');
    return;
  }

  await mongoose.connect(mongoUri);
  mongoConnected = true;
  console.log(`Connected to MongoDB (${embeddedMongoServer ? 'embedded local' : 'external'} mode)`);
}

export function usingMongo() {
  return mongoConnected;
}

async function resolveMongoUri() {
  if (process.env.USE_EMBEDDED_MONGO === 'true') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.join(backendRoot, '.mongo-data');
    await fs.mkdir(dbPath, { recursive: true });

    embeddedMongoServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'expense_tracker',
        dbPath,
        storageEngine: 'wiredTiger'
      }
    });

    return embeddedMongoServer.getUri('expense_tracker');
  }

  if (process.env.MONGO_URI) {
    return process.env.MONGO_URI;
  }

  return '';
}

