import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import * as Sentry from '@sentry/node';
import { config } from './core/config/index.js';
import { registerModules } from './moduleLoader.js';
import prisma from './core/config/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import { NotFoundError } from './utils/errors.js';
import { logger } from './core/utils/logger.js';

if (config.sentryDsn) {
  Sentry.init({
    dsn: config.sentryDsn,
    environment: config.nodeEnv,
    integrations: [Sentry.expressIntegration()],
    tracesSampleRate: 0.1,
  });
}

const app = express();

app.use(helmet({
  contentSecurityPolicy: config.nodeEnv === 'production',
  crossOriginEmbedderPolicy: false,
}));

const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 200,
  message: { success: false, error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests' } },
  standardHeaders: true,
  legacyHeaders: false,
});
const API_V1 = '/api/v1';
app.use(API_V1, generalLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, error: { code: 'TOO_MANY_REQUESTS', message: 'Too many login attempts' } },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(`${API_V1}/auth/login`, authLimiter);

// CORS
app.use(cors({
  origin: config.nodeEnv === 'development'
    ? true
    : (origin, cb) => {
        const allowed = (config.frontendUrl || '').replace(/\/$/, '');
        if (!origin) return cb(null, true);
        if (allowed && (origin === allowed || origin.startsWith(allowed))) return cb(null, origin);
        if (allowed && origin.includes('vercel.app')) return cb(null, origin);
        return cb(null, allowed || origin);
      },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
}));
app.use(express.json());

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Systems API',
    version: '1.0.0',
    status: 'running',
    platform: {
      name: 'Systems',
      description: 'Unified platform for managing multiple internal business processes',
      modules: [
        {
            id: 'meter-readings',
            name: 'Meter Readings',
            endpoints: {
              machines: '/api/v1/machines',
              readings: '/api/v1/readings'
            }
          }
      ]
    },
    endpoints: {
      health: '/api/v1/health',
      auth: '/api/v1/auth/login',
      dashboard: '/api/v1/dashboard'
    }
  });
});

// API v1 routes (module loader)
await registerModules(app, API_V1);

// Health check
app.get(`${API_V1}/health`, (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res, next) => {
  next(new NotFoundError('Route'));
});

// Sentry error capture (must be before our error handler)
if (config.sentryDsn) {
  Sentry.setupExpressErrorHandler(app);
}

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
const start = async () => {
  try {
    await prisma.$connect();
    logger.info('Database connected successfully');

    app.listen(config.port, () => {
      logger.info({ port: config.port, env: config.nodeEnv }, 'Server running');
    });
  } catch (error) {
    logger.fatal({ err: error }, 'Failed to start server');
    process.exit(1);
  }
};

start();

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
