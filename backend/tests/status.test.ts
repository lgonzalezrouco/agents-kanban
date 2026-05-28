import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '@/ui/http/server.js';
import { makeTestAppOptions } from './helpers/makeTestDeps.js';
import { TEST_ENV } from './helpers/testEnv.js';

const env = { ...TEST_ENV, PORT: 3000 };

describe('GET /api/status', () => {
  it('returns 401 without session', async () => {
    const app = createApp(makeTestAppOptions({}, env, { authenticated: false }));
    const res = await request(app).get('/api/status');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 200 with session', async () => {
    const app = createApp(makeTestAppOptions({}, env));
    const res = await request(app).get('/api/status');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'ok',
      service: 'agent-dashboard-backend',
    });
  });
});
