import type { JobsRouterDeps } from '@/ui/http/routes/jobsRouter.js';

// Stub no-op deps for tests that only exercise routes unrelated to jobs (health, status)
export function makeTestDeps(): Omit<JobsRouterDeps, 'secret'> {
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
  };
}
