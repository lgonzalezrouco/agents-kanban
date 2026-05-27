import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '@/ui/http/server.js';
import { makeTestDeps } from './helpers/makeTestDeps.js';
import { TEST_ENV } from './helpers/testEnv.js';

const env = { ...TEST_ENV, PORT: 3000 };

describe('GET /api/status', () => {
  it('returns 401 without X-Api-Key', async () => {
    const app = createApp(env, makeTestDeps(), { error: () => {} });
    const res = await request(app).get('/api/status');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 401 with invalid key', async () => {
    const app = createApp(env, makeTestDeps(), { error: () => {} });
    const res = await request(app).get('/api/status').set('X-Api-Key', 'wrong');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 200 with valid key', async () => {
    const app = createApp(env, makeTestDeps(), { error: () => {} });
    const res = await request(app).get('/api/status').set('X-Api-Key', 'test-secret');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'ok',
      service: 'agent-dashboard-backend',
    });
  });
});
