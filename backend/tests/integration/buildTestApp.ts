// backend/tests/integration/buildTestApp.ts
import { toNodeHandler } from 'better-auth/node';
import { createAuth } from '@/infrastructure/auth/createAuth.js';
import { createApp } from '@/ui/http/server.js';
import {
  createRejectingSessionAuth,
  createTestSessionAuth,
} from '@/ui/http/middleware/testSessionAuth.js';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { SseEventPublisher } from '@/infrastructure/events/SseEventPublisher.js';
import { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';
import { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import { CreateJobUseCaseImpl } from '@/application/CreateJobUseCaseImpl.js';
import { RunJobUseCaseImpl } from '@/application/RunJobUseCaseImpl.js';
import { ApproveHumanGateUseCaseImpl } from '@/application/ApproveHumanGateUseCaseImpl.js';
import { CancelJobUseCaseImpl } from '@/application/CancelJobUseCaseImpl.js';
import { GetJobUseCaseImpl } from '@/application/GetJobUseCaseImpl.js';
import { ListJobsUseCaseImpl } from '@/application/ListJobsUseCaseImpl.js';
import { StreamJobEventsUseCaseImpl } from '@/application/StreamJobEventsUseCaseImpl.js';
import { ListRepositoriesUseCaseImpl } from '@/application/ListRepositoriesUseCaseImpl.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { Plan } from '@/model/plan/Plan.js';
import { PullRequest } from '@/model/source/PullRequest.js';
import { Branch } from '@/model/source/Branch.js';
import type { Express } from 'express';
import { buildRunner } from '../application/buildRunner.js';
import { TEST_ENV } from '../helpers/testEnv.js';
import { FakeRepositoryReader } from '../helpers/FakeRepositoryReader.js';
import { RepositorySummary } from '@/model/source/RepositorySummary.js';

const LOGGER = { info: () => {}, warn: () => {}, error: () => {} };

export interface TestApp {
  app: Express;
  launcher: BackgroundJobLauncher;
}

type BuildTestAppOptions = {
  authenticated?: boolean;
};

export function buildTestApp({ authenticated = true }: BuildTestAppOptions = {}): TestApp {
  const jobs = new InMemoryJobRepository();
  const sse = new SseEventPublisher();
  const dispatcher = new JobEventDispatcher(jobs, sse);

  const planRunner = new FakePlanRunner();
  const implRunner = new FakeImplementRunner();
  const reviewRunner = new FakeReviewRunner();

  // Set up fake runners with results so the pipeline can complete
  planRunner.setResult(new Plan('## Plan\n\nStep 1', new Date()));
  implRunner.setResult(
    PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x')),
  );
  // reviewRunner: no result needed (reviewer is null in most tests)

  const runner = buildRunner(planRunner, implRunner, reviewRunner);
  const runJob = new RunJobUseCaseImpl(jobs, runner, dispatcher);
  const launcher = new BackgroundJobLauncher(runJob, LOGGER);
  const createJob = new CreateJobUseCaseImpl(dispatcher, launcher);
  const approveHumanGate = new ApproveHumanGateUseCaseImpl(jobs, dispatcher, launcher);
  const cancelJob = new CancelJobUseCaseImpl(jobs, dispatcher, launcher);
  const getJob = new GetJobUseCaseImpl(jobs);
  const listJobs = new ListJobsUseCaseImpl(jobs);
  const streamJobEvents = new StreamJobEventsUseCaseImpl(sse, getJob);
  const repositoryReader = new FakeRepositoryReader();
  repositoryReader.setRepos([
    RepositorySummary.from(
      'octocat/Hello-World',
      'octocat',
      'Hello-World',
      'https://github.com/octocat/Hello-World',
      false,
      new Date('2026-05-20T12:00:00.000Z'),
    ),
    RepositorySummary.from(
      'octocat/agents-kanban',
      'octocat',
      'agents-kanban',
      'https://github.com/octocat/agents-kanban',
      true,
      new Date('2026-05-21T12:00:00.000Z'),
    ),
  ]);
  const listRepositories = new ListRepositoriesUseCaseImpl(repositoryReader);

  const authRoutes = toNodeHandler(createAuth(TEST_ENV));
  const sessionAuth = authenticated ? createTestSessionAuth() : createRejectingSessionAuth();

  const app = createApp({
    env: TEST_ENV,
    deps: {
      createJob,
      getJob,
      listJobs,
      approveHumanGate,
      cancelJob,
      streamJobEvents,
      listRepositories,
    },
    logger: LOGGER,
    authRoutes,
    sessionAuth,
  });
  return { app, launcher };
}
