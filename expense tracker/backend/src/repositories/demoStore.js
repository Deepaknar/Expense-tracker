import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { createDemoExpenses, demoUsers } from '../data/demoData.js';

export const memoryStore = {
  seeded: false,
  users: [],
  expenses: []
};

export async function seedMemoryStore() {
  if (memoryStore.seeded) {
    return;
  }

  const userLookup = new Map();

  for (const demoUser of demoUsers) {
    const id = randomUUID();
    userLookup.set(demoUser.email, id);
    memoryStore.users.push({
      id,
      name: demoUser.name,
      username: demoUser.username,
      email: demoUser.email,
      role: demoUser.role,
      passwordHash: await bcrypt.hash(demoUser.password, 10),
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }

  memoryStore.expenses = createDemoExpenses(userLookup).map((expense) => ({
    id: randomUUID(),
    ...expense,
    createdAt: new Date(),
    updatedAt: new Date()
  }));

  memoryStore.seeded = true;
}

