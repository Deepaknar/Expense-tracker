import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { usingMongo } from '../config/database.js';
import { Expense } from '../models/Expense.js';
import { memoryStore } from './demoStore.js';

function normalizeExpense(expense) {
  if (!expense) {
    return null;
  }

  const user = expense.user && typeof expense.user === 'object' ? expense.user : null;

  return {
    id: expense._id?.toString?.() || expense.id,
    user: user
      ? {
          id: user._id?.toString?.() || user.id,
          name: user.name,
          username: user.username,
          email: user.email,
          role: user.role
        }
      : expense.user?.toString?.() || expense.user,
    type: expense.type,
    category: expense.category,
    merchant: expense.merchant,
    amount: expense.amount,
    currency: expense.currency,
    date: expense.date,
    note: expense.note,
    createdAt: expense.createdAt,
    updatedAt: expense.updatedAt
  };
}

function applyAccessFilter(filter, currentUser, query = {}) {
  if (currentUser.role === 'admin') {
    if (query.userId) {
      filter.user = query.userId;
    }
  } else {
    filter.user = currentUser.id;
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.type) {
    filter.type = query.type;
  }

  if (query.from || query.to) {
    filter.date = {};
    if (query.from) {
      filter.date.$gte = new Date(query.from);
    }
    if (query.to) {
      filter.date.$lte = new Date(query.to);
    }
  }

  return filter;
}

function matchesMemoryFilter(expense, filter) {
  if (filter.user && expense.user !== filter.user) {
    return false;
  }
  if (filter.category && expense.category !== filter.category) {
    return false;
  }
  if (filter.type && expense.type !== filter.type) {
    return false;
  }
  if (filter.date?.$gte && new Date(expense.date) < filter.date.$gte) {
    return false;
  }
  if (filter.date?.$lte && new Date(expense.date) > filter.date.$lte) {
    return false;
  }

  return true;
}

function populateMemoryExpense(expense) {
  const user = memoryStore.users.find((item) => item.id === expense.user);
  return normalizeExpense({ ...expense, user });
}

function createSummary(expenses) {
  const totals = expenses.reduce(
    (acc, expense) => {
      if (expense.type === 'income') {
        acc.income += expense.amount;
      } else {
        acc.expenses += expense.amount;
      }
      return acc;
    },
    { income: 0, expenses: 0 }
  );

  const categoryMap = new Map();
  const monthlyMap = new Map();

  for (const expense of expenses) {
    const signedAmount = expense.type === 'income' ? expense.amount : -expense.amount;
    categoryMap.set(expense.category, (categoryMap.get(expense.category) || 0) + signedAmount);

    const month = new Date(expense.date).toISOString().slice(0, 7);
    const current = monthlyMap.get(month) || { month, income: 0, expenses: 0 };
    current[expense.type === 'income' ? 'income' : 'expenses'] += expense.amount;
    monthlyMap.set(month, current);
  }

  return {
    totals: {
      ...totals,
      balance: totals.income - totals.expenses,
      savingsRate: totals.income ? Math.round(((totals.income - totals.expenses) / totals.income) * 100) : 0
    },
    byCategory: Array.from(categoryMap, ([category, total]) => ({ category, total })).sort(
      (a, b) => Math.abs(b.total) - Math.abs(a.total)
    ),
    monthly: Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month))
  };
}

function mongoFilter(filter) {
  const next = { ...filter };
  if (next.user && mongoose.Types.ObjectId.isValid(next.user)) {
    next.user = new mongoose.Types.ObjectId(next.user);
  }
  return next;
}

export const expenseRepository = {
  async list(currentUser, query = {}) {
    const filter = applyAccessFilter({}, currentUser, query);

    if (usingMongo()) {
      const expenses = await Expense.find(filter)
        .populate('user', 'name username email role')
        .sort({ date: -1, createdAt: -1 })
        .lean();
      return expenses.map(normalizeExpense);
    }

    return memoryStore.expenses
      .filter((expense) => matchesMemoryFilter(expense, filter))
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .map(populateMemoryExpense);
  },

  async create(currentUser, payload) {
    const expense = {
      ...payload,
      user: payload.user || currentUser.id,
      date: new Date(payload.date)
    };

    if (usingMongo()) {
      const created = await Expense.create(expense);
      const populated = await created.populate('user', 'name username email role');
      return normalizeExpense(populated.toObject());
    }

    const created = {
      id: randomUUID(),
      ...expense,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    memoryStore.expenses.push(created);
    return populateMemoryExpense(created);
  },

  async update(id, currentUser, payload) {
    const existing = usingMongo()
      ? normalizeExpense(await Expense.findById(id).lean())
      : normalizeExpense(memoryStore.expenses.find((expense) => expense.id === id));

    if (!existing) {
      return null;
    }

    if (currentUser.role !== 'admin' && existing.user !== currentUser.id) {
      const error = new Error('You can only update your own expenses.');
      error.status = 403;
      throw error;
    }

    if (usingMongo()) {
      const updated = await Expense.findByIdAndUpdate(id, { ...payload, date: new Date(payload.date) }, { new: true })
        .populate('user', 'name username email role')
        .lean();
      return normalizeExpense(updated);
    }

    const index = memoryStore.expenses.findIndex((expense) => expense.id === id);
    memoryStore.expenses[index] = {
      ...memoryStore.expenses[index],
      ...payload,
      date: new Date(payload.date),
      updatedAt: new Date()
    };
    return populateMemoryExpense(memoryStore.expenses[index]);
  },

  async remove(id, currentUser) {
    const existing = usingMongo()
      ? normalizeExpense(await Expense.findById(id).lean())
      : normalizeExpense(memoryStore.expenses.find((expense) => expense.id === id));

    if (!existing) {
      return false;
    }

    if (currentUser.role !== 'admin' && existing.user !== currentUser.id) {
      const error = new Error('You can only delete your own expenses.');
      error.status = 403;
      throw error;
    }

    if (usingMongo()) {
      await Expense.findByIdAndDelete(id);
      return true;
    }

    const index = memoryStore.expenses.findIndex((expense) => expense.id === id);
    memoryStore.expenses.splice(index, 1);
    return true;
  },

  async summary(currentUser, query = {}) {
    const filter = applyAccessFilter({}, currentUser, query);

    if (usingMongo()) {
      const [result] = await Expense.aggregate([
        { $match: mongoFilter(filter) },
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
                  expenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } }
                }
              }
            ],
            byCategory: [
              {
                $group: {
                  _id: '$category',
                  total: {
                    $sum: {
                      $cond: [{ $eq: ['$type', 'income'] }, '$amount', { $multiply: ['$amount', -1] }]
                    }
                  }
                }
              },
              { $project: { _id: 0, category: '$_id', total: 1 } },
              { $sort: { total: -1 } }
            ],
            monthly: [
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
                  income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
                  expenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } }
                }
              },
              { $project: { _id: 0, month: '$_id', income: 1, expenses: 1 } },
              { $sort: { month: 1 } }
            ]
          }
        }
      ]);

      const totals = result?.totals?.[0] || { income: 0, expenses: 0 };
      return {
        totals: {
          income: totals.income,
          expenses: totals.expenses,
          balance: totals.income - totals.expenses,
          savingsRate: totals.income ? Math.round(((totals.income - totals.expenses) / totals.income) * 100) : 0
        },
        byCategory: result?.byCategory || [],
        monthly: result?.monthly || []
      };
    }

    const expenses = memoryStore.expenses.filter((expense) => matchesMemoryFilter(expense, filter));
    return createSummary(expenses);
  }
};
