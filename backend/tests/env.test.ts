import { afterEach, describe, expect, it } from 'vitest';

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe('loadEnv', () => {
  it('requires DASHBOARD_SECRET', async () => {
    delete process.env.DASHBOARD_SECRET;
    process.env.NODE_ENV = 'development';
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    const { loadEnv } = await import('../src/config/env.js');
    expect(() => loadEnv()).toThrow(/DASHBOARD_SECRET/);
  });

  it('defaults PORT and CORS_ORIGIN in development', async () => {
    process.env.DASHBOARD_SECRET = 'test-secret';
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    process.env.NODE_ENV = 'development';
    delete process.env.PORT;
    delete process.env.CORS_ORIGIN;
    const { loadEnv } = await import('../src/config/env.js');
    const env = loadEnv();
    expect(env.PORT).toBe(3000);
    expect(env.CORS_ORIGIN).toBe('http://localhost:5173');
  });

  it('requires CORS_ORIGIN in production', async () => {
    process.env.DASHBOARD_SECRET = 'test-secret';
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ORIGIN;
    const { loadEnv } = await import('../src/config/env.js');
    expect(() => loadEnv()).toThrow(/CORS_ORIGIN/);
  });

  it('strips trailing slash from CORS_ORIGIN', async () => {
    process.env.DASHBOARD_SECRET = 'test-secret';
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGIN = 'https://agents-kanban-lac.vercel.app/';
    const { loadEnv } = await import('../src/config/env.js');
    expect(loadEnv().CORS_ORIGIN).toBe('https://agents-kanban-lac.vercel.app');
  });
});
