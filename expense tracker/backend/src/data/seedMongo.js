import bcrypt from 'bcryptjs';
import { demoUsers, createDemoExpenses } from './demoData.js';
import { Expense } from '../models/Expense.js';
import { User } from '../models/User.js';

export async function seedMongoData() {
  if (process.env.AUTO_SEED === 'false') {
    return;
  }

  const userLookup = new Map();

  for (const demoUser of demoUsers) {
    const passwordHash = await bcrypt.hash(demoUser.password, 10);
    const user = await User.findOneAndUpdate(
      { email: demoUser.email },
      {
        $set: {
          name: demoUser.name,
          username: demoUser.username,
          passwordHash,
          role: demoUser.role
        },
        $setOnInsert: {
          email: demoUser.email
        }
      },
      { new: true, upsert: true }
    );
    userLookup.set(demoUser.email, user._id);
  }

  const expenses = createDemoExpenses(userLookup);
  for (const [, userId] of userLookup.entries()) {
    const existingCount = await Expense.countDocuments({ user: userId });
    if (existingCount === 0) {
      await Expense.insertMany(expenses.filter((expense) => expense.user.toString() === userId.toString()));
    }
  }
}

