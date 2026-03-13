import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  JWT_SECRET: z.string().optional().default('fallback-secret-key'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  FRONTEND_URL: z.string().optional().transform((v) => (v && v.trim()) ? v.replace(/\/$/, '') : 'http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);
const env = parsed.success ? parsed.data : {
  PORT: parseInt(process.env.PORT, 10) || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'fallback-secret-key',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  DATABASE_URL: process.env.DATABASE_URL,
  SENTRY_DSN: process.env.SENTRY_DSN || '',
};

if (env.NODE_ENV === 'production') {
  if (!env.DATABASE_URL || !env.JWT_SECRET || env.JWT_SECRET === 'fallback-secret-key') {
    console.error('Production requires DATABASE_URL and a strong JWT_SECRET (not the default).');
    process.exit(1);
  }
}

export const config = {
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN,
  frontendUrl: env.FRONTEND_URL,
  databaseUrl: env.DATABASE_URL,
  sentryDsn: (env.SENTRY_DSN && env.SENTRY_DSN.trim()) ? env.SENTRY_DSN : null,
};
