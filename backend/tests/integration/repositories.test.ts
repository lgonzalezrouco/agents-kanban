import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '@/ui/http/server.js';
import { DomainError } from '@/model/error/DomainError.js';
import { buildTestApp } from './buildTestApp.js';
import { TEST_ENV } from '../helpers/testEnv.js';
import { makeTestDeps } from '../helpers/makeTestDeps.js';

const AUTH = { 'X-Api-Key': TEST_ENV.BETTER_AUTH_SECRET };

describe('GET /repositories', () => {
  let app: ReturnType<typeof buildTestApp>['app'];

  beforeEach(() => {
    ({ app } = buildTestApp());
  });

  it('returns repository summaries', async () => {
    const res = await request(app).get('/repositories').set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        fullName: 'octocat/Hello-World',
        owner: 'octocat',
        name: 'Hello-World',
        url: 'https://github.com/octocat/Hello-World',
        private: false,
        pushedAt: '2026-05-20T12:00:00.000Z',
      },
      {
        fullName: 'octocat/agents-kanban',
        owner: 'octocat',
        name: 'agents-kanban',
        url: 'https://github.com/octocat/agents-kanban',
        private: true,
        pushedAt: '2026-05-21T12:00:00.000Z',
      },
    ]);
  });

  it('filters repositories with q query param', async () => {
    const res = await request(app).get('/repositories').query({ q: 'agents' }).set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]?.fullName).toBe('octocat/agents-kanban');
  });

  it('returns 400 when listing fails with DomainError', async () => {
    const message = 'GitHub listUserRepos failed (401): Bad credentials';
    const deps = {
      ...makeTestDeps(),
      listRepositories: {
        execute: async () => {
          throw new DomainError(message);
        },
      },
    };
    const testApp = createApp(TEST_ENV, deps, { error: () => {} });
    const res = await request(testApp).get('/repositories').set(AUTH);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: { code: 'domain', message },
    });
  });
});
