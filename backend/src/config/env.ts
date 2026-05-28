import { z } from 'zod';

export interface Env {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  CORS_ORIGIN: string;
  CURSOR_API_KEY: string;
  GITHUB_TOKEN: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  DATABASE_URL: string;
  DATABASE_URL_MIGRATE: string | undefined;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  AUTH_ALLOWED_GITHUB_LOGINS: readonly string[];
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    CORS_ORIGIN: z.string().url().optional(),
    CURSOR_API_KEY: z.string().min(1),
    GITHUB_TOKEN: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.string().url(),
    DATABASE_URL: z.string().url(),
    DATABASE_URL_MIGRATE: z.string().url().optional(),
    GITHUB_CLIENT_ID: z.string().min(1),
    GITHUB_CLIENT_SECRET: z.string().min(1),
    AUTH_ALLOWED_GITHUB_LOGINS: z.string().min(1),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && !data.CORS_ORIGIN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CORS_ORIGIN'],
        message: 'CORS_ORIGIN is required in production',
      });
    }

    if (data.NODE_ENV !== 'test' && !data.DATABASE_URL_MIGRATE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['DATABASE_URL_MIGRATE'],
        message: 'DATABASE_URL_MIGRATE is required outside test',
      });
    }

    if (data.NODE_ENV === 'production') {
      let databaseUrl: URL;
      try {
        databaseUrl = new URL(data.DATABASE_URL);
      } catch {
        return;
      }
      const suggestsPooler = data.DATABASE_URL.includes('pooler') || databaseUrl.port === '6543';
      if (!suggestsPooler) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DATABASE_URL'],
          message:
            'DATABASE_URL should use the Supabase transaction pooler (host contains "pooler" or port 6543)',
        });
      }
    }
  });

function parseAllowedGithubLogins(raw: string): readonly string[] {
  return raw
    .split(',')
    .map((login) => login.trim().toLowerCase())
    .filter((login) => login.length > 0);
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, '');
}

function warnIfDatabaseUrlNotPooler(nodeEnv: Env['NODE_ENV'], databaseUrl: string): void {
  if (nodeEnv !== 'development') return;
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    return;
  }
  const suggestsPooler = databaseUrl.includes('pooler') || parsed.port === '6543';
  if (!suggestsPooler) {
    console.warn(
      '[env] DATABASE_URL does not look like a Supabase transaction pooler (expected host containing "pooler" or port 6543)',
    );
  }
}

export function loadEnv(): Env {
  const parsed = envSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
    CURSOR_API_KEY: process.env.CURSOR_API_KEY,
    GITHUB_TOKEN: process.env.GITHUB_TOKEN,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_URL_MIGRATE: process.env.DATABASE_URL_MIGRATE,
    GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
    AUTH_ALLOWED_GITHUB_LOGINS: process.env.AUTH_ALLOWED_GITHUB_LOGINS,
  });

  const rawCorsOrigin =
    parsed.CORS_ORIGIN ?? (parsed.NODE_ENV === 'production' ? undefined : 'http://localhost:5173');

  if (!rawCorsOrigin) throw new Error('CORS_ORIGIN is required in production');

  warnIfDatabaseUrlNotPooler(parsed.NODE_ENV, parsed.DATABASE_URL);

  return {
    NODE_ENV: parsed.NODE_ENV,
    PORT: parsed.PORT,
    CORS_ORIGIN: stripTrailingSlash(rawCorsOrigin),
    CURSOR_API_KEY: parsed.CURSOR_API_KEY,
    GITHUB_TOKEN: parsed.GITHUB_TOKEN,
    BETTER_AUTH_SECRET: parsed.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: stripTrailingSlash(parsed.BETTER_AUTH_URL),
    DATABASE_URL: parsed.DATABASE_URL,
    DATABASE_URL_MIGRATE: parsed.DATABASE_URL_MIGRATE,
    GITHUB_CLIENT_ID: parsed.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: parsed.GITHUB_CLIENT_SECRET,
    AUTH_ALLOWED_GITHUB_LOGINS: parseAllowedGithubLogins(parsed.AUTH_ALLOWED_GITHUB_LOGINS),
  };
}
