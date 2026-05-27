import type { Env } from '@/config/env.js';

export const TEST_ENV: Env = {
  NODE_ENV: 'test',
  PORT: 0,
  DASHBOARD_SECRET: 'test-secret',
  CORS_ORIGIN: 'http://localhost:5173',
  CURSOR_API_KEY: 'test-cursor-key',
  GITHUB_TOKEN: 'test-github-token',
};
