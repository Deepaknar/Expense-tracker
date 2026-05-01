import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { usingMongo } from './config/database.js';
import { adminRouter } from './routes/adminRoutes.js';
import { authRouter } from './routes/authRoutes.js';
import { expenseRouter } from './routes/expenseRoutes.js';
import { integrationRouter } from './routes/integrationRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: resolveCorsOrigin }));
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan('dev'));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 250,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: usingMongo() ? 'mongo' : 'memory',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/expenses', expenseRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/integrations', integrationRouter);
  app.use(errorHandler);

  return app;
}

function resolveCorsOrigin(origin, callback) {
  if (!origin || isAllowedDevOrigin(origin)) {
    return callback(null, true);
  }

  callback(new Error(`Origin ${origin} is not allowed by CORS.`));
}

function isAllowedDevOrigin(origin) {
  const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (configuredOrigins.includes(origin)) {
    return true;
  }

  try {
    const { hostname, port } = new URL(origin);
    const isVitePort = port === '5173' || port === '5174';
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
    const isPrivateLan =
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname);

    return isVitePort && (isLocalHost || isPrivateLan);
  } catch (_error) {
    return false;
  }
}
