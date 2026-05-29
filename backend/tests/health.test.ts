import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '@/ui/http/server.js';
import { makeTestAppOptions } from './helpers/makeTestDeps.js';

describe('GET /health', () => {
  it('returns 200 without auth', async () => {
    const app = createApp(makeTestAppOptions());
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
