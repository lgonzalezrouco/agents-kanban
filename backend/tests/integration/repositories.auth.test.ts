import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './buildTestApp.js';
import { TEST_ENV } from '../helpers/testEnv.js';

describe('GET /repositories auth', () => {
  let app: ReturnType<typeof buildTestApp>['app'];

  beforeEach(() => {
    ({ app } = buildTestApp());
  });

  it('returns 401 without key', async () => {
    const res = await request(app).get('/repositories');
    expect(res.status).toBe(401);
  });

  it('returns 401 with wrong key', async () => {
    const res = await request(app).get('/repositories').set('X-Api-Key', 'wrong');
    expect(res.status).toBe(401);
  });

  it('returns 200 with valid key', async () => {
    const res = await request(app)
      .get('/repositories')
      .set('X-Api-Key', TEST_ENV.BETTER_AUTH_SECRET);
    expect(res.status).toBe(200);
  });
});
