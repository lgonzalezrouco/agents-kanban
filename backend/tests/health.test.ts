import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/ui/http/server.js';

describe('GET /health', () => {
  it('returns 200 without auth', async () => {
    const app = createApp({
      NODE_ENV: 'test',
      PORT: 3000,
      DASHBOARD_SECRET: 'test-secret',
      CORS_ORIGIN: 'http://localhost:5173',
    });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
