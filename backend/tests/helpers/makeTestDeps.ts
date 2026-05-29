import { toNodeHandler } from 'better-auth/node';
import type { Env } from '@/config/env.js';
import { createAuth } from '@/infrastructure/auth/createAuth.js';
import type { AppDeps, CreateAppOptions } from '@/ui/http/server.js';
import {
  createRejectingSessionAuth,
  createTestSessionAuth,
} from '@/ui/http/middleware/testSessionAuth.js';
import { TEST_ENV } from './testEnv.js';
import type { ErrorHandlerLogger } from '@/ui/http/middleware/errorHandler.js';

const TEST_LOGGER: ErrorHandlerLogger = { error: () => {} };

// Stub no-op deps for tests that only exercise routes unrelated to jobs (health, status)
export function makeTestDeps(): Omit<AppDeps, 'sessionAuth'> {
  return {
    createJob: {
      execute: () => Promise.reject(new Error('not implemented')),
    },
    getJob: {
      execute: () => Promise.resolve(null),
    },
    listJobs: {
      execute: () => Promise.resolve([]),
    },
    approveHumanGate: {
      execute: () => Promise.reject(new Error('not implemented')),
    },
    cancelJob: {
      execute: () => Promise.reject(new Error('not implemented')),
    },
    streamJobEvents: {
      execute: () => Promise.reject(new Error('not implemented')),
    },
    listRepositories: {
      execute: () => Promise.resolve([]),
    },
  };
}

type MakeTestAppOptionsConfig = {
  authenticated?: boolean;
};

export function makeTestAppOptions(
  depsOverrides: Partial<Omit<AppDeps, 'sessionAuth'>> = {},
  env: Env = { ...TEST_ENV, PORT: 3000 },
  { authenticated = true }: MakeTestAppOptionsConfig = {},
): CreateAppOptions {
  return {
    env,
    deps: { ...makeTestDeps(), ...depsOverrides },
    logger: TEST_LOGGER,
    authRoutes: toNodeHandler(createAuth(env)),
    sessionAuth: authenticated ? createTestSessionAuth() : createRejectingSessionAuth(),
  };
}
