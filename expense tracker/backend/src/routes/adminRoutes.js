import express from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { expenseRepository } from '../repositories/expenseRepository.js';
import { userRepository } from '../repositories/userRepository.js';

export const adminRouter = express.Router();

const roleSchema = z.object({
  role: z.enum(['user', 'admin'])
});

adminRouter.use(authenticate, requireRole('admin'), requireDeepakAdmin);

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const users = await userRepository.list();
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/users/:id/role', async (req, res, next) => {
  try {
    const payload = roleSchema.parse(req.body);
    const user = await userRepository.updateRole(req.params.id, payload.role);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/overview', async (req, res, next) => {
  try {
    const users = await userRepository.list();
    const summary = await expenseRepository.summary(req.user);

    res.json({
      overview: {
        users: users.length,
        admins: users.filter((user) => user.role === 'admin').length,
        trackedVolume: summary.totals.income + summary.totals.expenses,
        savingsRate: summary.totals.savingsRate
      }
    });
  } catch (error) {
    next(error);
  }
});

function requireDeepakAdmin(req, res, next) {
  if (req.user?.username !== 'deepak') {
    return res.status(403).json({ message: 'Only Deepak can access the admin section.' });
  }

  next();
}

