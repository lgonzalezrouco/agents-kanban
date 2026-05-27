import { loadEnv } from '@/config/env.js';
import { createApp } from '@/ui/http/server.js';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { SseEventPublisher } from '@/infrastructure/events/SseEventPublisher.js';
import { createLogger } from '@/infrastructure/logging/Logger.js';
import { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import { CreateJobUseCaseImpl } from '@/application/CreateJobUseCaseImpl.js';
import { GetJobUseCaseImpl } from '@/application/GetJobUseCaseImpl.js';
import { ListJobsUseCaseImpl } from '@/application/ListJobsUseCaseImpl.js';
import { ApproveHumanGateUseCaseImpl } from '@/application/ApproveHumanGateUseCaseImpl.js';
import { CancelJobUseCaseImpl } from '@/application/CancelJobUseCaseImpl.js';
import { StreamJobEventsUseCaseImpl } from '@/application/StreamJobEventsUseCaseImpl.js';
import { RunJobUseCaseImpl } from '@/application/RunJobUseCaseImpl.js';
import { PipelineRunner } from '@/model/runner/PipelineRunner.js';
import { HumanGateRunner } from '@/infrastructure/runners/HumanGateRunner.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';
import type { NodeType } from '@/model/pipeline/NodeType.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';

const env = loadEnv();
const logger = createLogger();

// Infrastructure
const jobs = new InMemoryJobRepository();
const eventPublisher = new SseEventPublisher(logger);
const dispatcher = new JobEventDispatcher(jobs, eventPublisher);

// Node runners — plan and implement will be replaced with real Cursor runners in a future PR
const planRunner = new FakePlanRunner();
const implementRunner = new FakeImplementRunner();
const reviewRunner = new FakeReviewRunner();
const humanGateRunner = new HumanGateRunner();

const runners = new Map<NodeType, NodeRunner>([
  ['plan', planRunner],
  ['implement', implementRunner],
  ['review', reviewRunner],
  ['humanGate', humanGateRunner],
]);

const pipelineRunner = new PipelineRunner(runners);

// Application services
const getJob = new GetJobUseCaseImpl(jobs);
const runJob = new RunJobUseCaseImpl(jobs, pipelineRunner, dispatcher);
const launcher = new BackgroundJobLauncher(runJob, logger);
const createJob = new CreateJobUseCaseImpl(dispatcher, launcher);
const listJobs = new ListJobsUseCaseImpl(jobs);
const approveHumanGate = new ApproveHumanGateUseCaseImpl(jobs, dispatcher, launcher);
const cancelJob = new CancelJobUseCaseImpl(jobs, dispatcher, launcher);
const streamJobEvents = new StreamJobEventsUseCaseImpl(eventPublisher, getJob);

const app = createApp(
  env,
  { createJob, getJob, listJobs, approveHumanGate, cancelJob, streamJobEvents },
  logger,
);

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'Backend listening');
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'Shutdown initiated');
  eventPublisher.closeAll();
  server.close();
  await launcher.awaitAll();
  process.exit(0);
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
