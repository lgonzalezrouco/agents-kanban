import { z } from 'zod';

export interface Env {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  DASHBOARD_SECRET: string;
  CORS_ORIGIN: string;
  CURSOR_API_KEY: string;
  GITHUB_TOKEN: string;
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DASHBOARD_SECRET: z.string().min(1),
    CORS_ORIGIN: z.string().url().optional(),
    CURSOR_API_KEY: z.string().min(1),
    GITHUB_TOKEN: z.string().min(1),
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

export function loadEnv(): Env {
  const parsed = envSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    DASHBOARD_SECRET: process.env.DASHBOARD_SECRET,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
    CURSOR_API_KEY: process.env.CURSOR_API_KEY,
    GITHUB_TOKEN: process.env.GITHUB_TOKEN,
  });

  const rawCorsOrigin =
    parsed.CORS_ORIGIN ?? (parsed.NODE_ENV === 'production' ? undefined : 'http://localhost:5173');

  if (!rawCorsOrigin) throw new Error('CORS_ORIGIN is required in production');

  return {
    NODE_ENV: parsed.NODE_ENV,
    PORT: parsed.PORT,
    DASHBOARD_SECRET: parsed.DASHBOARD_SECRET,
    CORS_ORIGIN: rawCorsOrigin.replace(/\/$/, ''),
    CURSOR_API_KEY: parsed.CURSOR_API_KEY,
    GITHUB_TOKEN: parsed.GITHUB_TOKEN,
  };
}
