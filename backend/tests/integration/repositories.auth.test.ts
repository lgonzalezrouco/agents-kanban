import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './buildTestApp.js';

describe('GET /repositories auth', () => {
  it('returns 401 without session', async () => {
    const { app } = buildTestApp({ authenticated: false });
    const res = await request(app).get('/repositories');
    expect(res.status).toBe(401);
  });

  it('returns 200 with session', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/repositories');
    expect(res.status).toBe(200);
  });
});
