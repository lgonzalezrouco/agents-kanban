import type { RequestHandler } from 'express';
import type { Auth } from '@/infrastructure/auth/createAuth.js';

type AuthSession = NonNullable<Awaited<ReturnType<Auth['api']['getSession']>>>;

const now = new Date('2026-05-28T12:00:00.000Z');

const TEST_AUTH_SESSION: AuthSession = {
  session: {
    id: 'test-session-id',
    createdAt: now,
    updatedAt: now,
    userId: 'test-user-id',
    expiresAt: new Date('2026-06-04T12:00:00.000Z'),
    token: 'test-session-token',
  },
  user: {
    id: 'test-user-id',
    createdAt: now,
    updatedAt: now,
    email: 'test@example.com',
    emailVerified: true,
    name: 'Test User',
    githubLogin: 'octocat',
  },
};

export function createTestSessionAuth(): RequestHandler {
  return (req, _res, next) => {
    req.authSession = TEST_AUTH_SESSION;
    next();
  };
}

export function createRejectingSessionAuth(): RequestHandler {
  return (_req, res, _next) => {
    res.status(401).json({ error: 'Unauthorized' });
  };
}
