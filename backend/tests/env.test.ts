import { afterEach, describe, expect, it } from 'vitest';

const ORIGINAL_ENV = { ...process.env };

function setRequiredAuthEnv(): void {
  process.env.BETTER_AUTH_SECRET = 'test-auth-secret-32-chars-minimum!!';
  process.env.BETTER_AUTH_URL = 'http://localhost:3000';
  process.env.DATABASE_URL = 'postgres://localhost:5432/test';
  process.env.DATABASE_URL_MIGRATE = 'postgres://localhost:5432/test';
  process.env.GITHUB_CLIENT_ID = 'test-github-client-id';
  process.env.GITHUB_CLIENT_SECRET = 'test-github-client-secret';
  process.env.AUTH_ALLOWED_GITHUB_LOGINS = 'octocat';
}

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe('loadEnv', () => {
  it('requires BETTER_AUTH_SECRET', async () => {
    delete process.env.BETTER_AUTH_SECRET;
    process.env.DATABASE_URL = 'postgres://localhost/test';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';
    process.env.GITHUB_CLIENT_ID = 'id';
    process.env.GITHUB_CLIENT_SECRET = 'secret';
    process.env.AUTH_ALLOWED_GITHUB_LOGINS = 'octocat';
    process.env.CURSOR_API_KEY = 'k';
    process.env.GITHUB_TOKEN = 'k';
    const { loadEnv } = await import('@/config/env.js');
    expect(() => loadEnv()).toThrow(/BETTER_AUTH_SECRET/);
  });

  it('defaults PORT and CORS_ORIGIN in development', async () => {
    setRequiredAuthEnv();
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    process.env.NODE_ENV = 'development';
    delete process.env.PORT;
    delete process.env.CORS_ORIGIN;
    const { loadEnv } = await import('@/config/env.js');
    const env = loadEnv();
    expect(env.PORT).toBe(3000);
    expect(env.CORS_ORIGIN).toBe('http://localhost:5173');
  });

  it('requires CORS_ORIGIN in production', async () => {
    setRequiredAuthEnv();
    process.env.DATABASE_URL = 'postgres://aws-0-us-east-1.pooler.supabase.com:6543/postgres';
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ORIGIN;
    const { loadEnv } = await import('@/config/env.js');
    expect(() => loadEnv()).toThrow(/CORS_ORIGIN/);
  });

  it('strips trailing slash from CORS_ORIGIN', async () => {
    setRequiredAuthEnv();
    process.env.DATABASE_URL = 'postgres://aws-0-us-east-1.pooler.supabase.com:6543/postgres';
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGIN = 'https://agents-kanban-lac.vercel.app/';
    const { loadEnv } = await import('@/config/env.js');
    expect(loadEnv().CORS_ORIGIN).toBe('https://agents-kanban-lac.vercel.app');
  });

  it('parses AUTH_ALLOWED_GITHUB_LOGINS to lowercase trimmed list', async () => {
    setRequiredAuthEnv();
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    process.env.NODE_ENV = 'development';
    process.env.AUTH_ALLOWED_GITHUB_LOGINS = ' Octocat, foo ';
    const { loadEnv } = await import('@/config/env.js');
    expect(loadEnv().AUTH_ALLOWED_GITHUB_LOGINS).toEqual(['octocat', 'foo']);
  });

  it('strips trailing slash from BETTER_AUTH_URL', async () => {
    setRequiredAuthEnv();
    process.env.CURSOR_API_KEY = 'test-cursor-key';
    process.env.GITHUB_TOKEN = 'test-github-token';
    process.env.NODE_ENV = 'development';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000/';
    const { loadEnv } = await import('@/config/env.js');
    expect(loadEnv().BETTER_AUTH_URL).toBe('http://localhost:3000');
  });
});
