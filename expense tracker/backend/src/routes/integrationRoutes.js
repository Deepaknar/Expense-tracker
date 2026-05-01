import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { getExchangeRates } from '../services/currencyService.js';

export const integrationRouter = express.Router();

integrationRouter.get('/rates', authenticate, async (req, res, next) => {
  try {
    const base = String(req.query.base || 'USD').toUpperCase();
    const symbols = String(req.query.symbols || 'INR,EUR,GBP').toUpperCase();
    const rates = await getExchangeRates(base, symbols);
    res.json({ rates });
  } catch (error) {
    next(error);
  }
});

