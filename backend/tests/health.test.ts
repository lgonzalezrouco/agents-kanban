import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '@/ui/http/server.js';
import { makeTestDeps } from './helpers/makeTestDeps.js';
import { TEST_ENV } from './helpers/testEnv.js';

describe('GET /health', () => {
  it('returns 200 without auth', async () => {
    const app = createApp({ ...TEST_ENV, PORT: 3000 }, makeTestDeps(), { error: () => {} });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
