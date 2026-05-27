// backend/tests/integration/buildTestApp.ts
import { createApp } from '@/ui/http/server.js';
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
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { Plan } from '@/model/plan/Plan.js';
import { PullRequest } from '@/model/source/PullRequest.js';
import { Branch } from '@/model/source/Branch.js';
import type { Express } from 'express';
import { buildRunner } from '../application/buildRunner.js';

const LOGGER = { info: () => {}, warn: () => {}, error: () => {} };

export interface TestApp {
  app: Express;
  launcher: BackgroundJobLauncher;
}

export function buildTestApp(): TestApp {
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

  const env = {
    NODE_ENV: 'test' as const,
    PORT: 0,
    DASHBOARD_SECRET: 'test-secret',
    CORS_ORIGIN: 'http://localhost:5173',
  };

  const app = createApp(
    env,
    { createJob, getJob, listJobs, approveHumanGate, cancelJob, streamJobEvents },
    LOGGER,
  );
  return { app, launcher };
}
