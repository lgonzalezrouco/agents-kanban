import type { Env } from '@/config/env.js';

export const TEST_ENV: Env = {
  NODE_ENV: 'test',
  PORT: 0,
  CORS_ORIGIN: 'http://localhost:5173',
  CURSOR_API_KEY: 'test-cursor-key',
  GITHUB_TOKEN: 'test-github-token',
  BETTER_AUTH_SECRET: 'test-auth-secret-32-chars-minimum!!',
  BETTER_AUTH_URL: 'http://localhost:3000',
  DATABASE_URL: 'postgres://localhost:5432/test',
  DATABASE_URL_MIGRATE: 'postgres://localhost:5432/test',
  GITHUB_CLIENT_ID: 'test-github-client-id',
  GITHUB_CLIENT_SECRET: 'test-github-client-secret',
  AUTH_ALLOWED_GITHUB_LOGINS: ['octocat'],
};
