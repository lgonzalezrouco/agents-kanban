import { z } from 'zod';
import type { Env } from '../shared/Env.js';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DASHBOARD_SECRET: z.string().min(1),
    CORS_ORIGIN: z.string().url().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && !data.CORS_ORIGIN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CORS_ORIGIN'],
        message: 'CORS_ORIGIN is required in production',
      });
    }
  });

export type { Env };

export function loadEnv(): Env {
  const parsed = envSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    DASHBOARD_SECRET: process.env.DASHBOARD_SECRET,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
  });

  const rawCorsOrigin =
    parsed.CORS_ORIGIN ?? (parsed.NODE_ENV === 'production' ? undefined : 'http://localhost:5173');

  if (!rawCorsOrigin) {
    throw new Error('CORS_ORIGIN is required in production');
  }

  // Browsers send Origin without a trailing slash; must match Access-Control-Allow-Origin exactly.
  const corsOrigin = rawCorsOrigin.replace(/\/$/, '');

  return {
    NODE_ENV: parsed.NODE_ENV,
    PORT: parsed.PORT,
    DASHBOARD_SECRET: parsed.DASHBOARD_SECRET,
    CORS_ORIGIN: corsOrigin,
  };
}
