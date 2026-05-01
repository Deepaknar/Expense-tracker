import express from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { expenseRepository } from '../repositories/expenseRepository.js';

export const expenseRouter = express.Router();

const expenseSchema = z.object({
  type: z.enum(['expense', 'income']),
  category: z.string().min(2),
  merchant: z.string().min(2),
  amount: z.coerce.number().positive(),
  currency: z.string().min(3).max(3).default('INR'),
  date: z.coerce.date(),
  note: z.string().optional().default('')
});

expenseRouter.use(authenticate);

expenseRouter.get('/', async (req, res, next) => {
  try {
    const expenses = await expenseRepository.list(req.user, req.query);
    res.json({ expenses });
  } catch (error) {
    next(error);
  }
});

expenseRouter.get('/summary', async (req, res, next) => {
  try {
    const summary = await expenseRepository.summary(req.user, req.query);
    res.json({ summary });
  } catch (error) {
    next(error);
  }
});

expenseRouter.post('/', async (req, res, next) => {
  try {
    const payload = expenseSchema.parse(req.body);
    const expense = await expenseRepository.create(req.user, payload);
    res.status(201).json({ expense });
  } catch (error) {
    next(error);
  }
});

expenseRouter.put('/:id', async (req, res, next) => {
  try {
    const payload = expenseSchema.parse(req.body);
    const expense = await expenseRepository.update(req.params.id, req.user, payload);

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found.' });
    }

    res.json({ expense });
  } catch (error) {
    next(error);
  }
});

expenseRouter.delete('/:id', async (req, res, next) => {
  try {
    const removed = await expenseRepository.remove(req.params.id, req.user);

    if (!removed) {
      return res.status(404).json({ message: 'Expense not found.' });
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

