import type { AppDeps } from '@/ui/http/server.js';
import { TEST_ENV } from './testEnv.js';

// Stub no-op deps for tests that only exercise routes unrelated to jobs (health, status)
export function makeTestDeps(): AppDeps {
  return {
    secret: TEST_ENV.BETTER_AUTH_SECRET,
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
