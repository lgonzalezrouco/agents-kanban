import { z } from 'zod';
import type { AuthEnv } from '@/infrastructure/auth/AuthEnv.js';
import { parseAllowedGithubLogins } from '@/infrastructure/auth/parseAllowedGithubLogins.js';

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') return undefined;
  return value;
}

const authMigrateEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().url(),
  DATABASE_URL_MIGRATE: z.preprocess(emptyToUndefined, z.string().url().optional()),
  CORS_ORIGIN: z.preprocess(emptyToUndefined, z.string().url().optional()),
  GITHUB_CLIENT_ID: z.preprocess(
    emptyToUndefined,
    z.string().min(1).default('local-github-client-id'),
  ),
  GITHUB_CLIENT_SECRET: z.preprocess(
    emptyToUndefined,
    z.string().min(1).default('local-github-client-secret'),
  ),
  AUTH_ALLOWED_GITHUB_LOGINS: z.preprocess(emptyToUndefined, z.string().min(1).default('octocat')),
});

/** Auth + DB fields only — used by `db:migrate` without requiring Cursor/GitHub API keys. */
export function loadAuthMigrateEnv(): AuthEnv {
  const parsed = authMigrateEnvSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_URL_MIGRATE: process.env.DATABASE_URL_MIGRATE,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
    GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
    AUTH_ALLOWED_GITHUB_LOGINS: process.env.AUTH_ALLOWED_GITHUB_LOGINS,
  });

  const migrateUrl = parsed.DATABASE_URL_MIGRATE ?? parsed.DATABASE_URL;
  const corsOrigin = (parsed.CORS_ORIGIN ?? 'http://localhost:5173').replace(/\/$/, '');

  process.env.BETTER_AUTH_SECRET ??= 'local-dev-better-auth-secret-32chars';
  process.env.BETTER_AUTH_URL ??= 'http://localhost:3000';

  return {
    NODE_ENV: parsed.NODE_ENV,
    CORS_ORIGIN: corsOrigin,
    DATABASE_URL: migrateUrl,
    GITHUB_CLIENT_ID: parsed.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: parsed.GITHUB_CLIENT_SECRET,
    AUTH_ALLOWED_GITHUB_LOGINS: parseAllowedGithubLogins(parsed.AUTH_ALLOWED_GITHUB_LOGINS),
  };
}
