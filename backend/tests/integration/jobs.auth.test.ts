// backend/tests/integration/jobs.auth.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './buildTestApp.js';

const ENDPOINTS = [
  { method: 'post', path: '/jobs' },
  { method: 'get', path: '/jobs' },
  { method: 'get', path: '/jobs/some-id' },
  { method: 'post', path: '/jobs/some-id/approve' },
  { method: 'post', path: '/jobs/some-id/cancel' },
  { method: 'get', path: '/jobs/some-id/stream' },
  { method: 'get', path: '/repositories' },
] as const;

describe('Auth middleware', () => {
  let app: ReturnType<typeof buildTestApp>['app'];

  beforeEach(() => {
    ({ app } = buildTestApp());
  });

  for (const { method, path } of ENDPOINTS) {
    it(`${method.toUpperCase()} ${path} returns 401 without key`, async () => {
      const res = await (request(app)[method] as (p: string) => request.Test)(path);
      expect(res.status).toBe(401);
    });

    it(`${method.toUpperCase()} ${path} returns 401 with wrong key`, async () => {
      const res = await (request(app)[method] as (p: string) => request.Test)(path).set(
        'X-Api-Key',
        'wrong',
      );
      expect(res.status).toBe(401);
    });
  }
});
