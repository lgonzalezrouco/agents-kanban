import { toNodeHandler } from 'better-auth/node';
import { loadEnv } from '@/config/env.js';
import { createAuth } from '@/infrastructure/auth/createAuth.js';
import { closeAuthPool } from '@/infrastructure/auth/createAuthPool.js';
import { createApp } from '@/ui/http/server.js';
import { createSessionAuth } from '@/ui/http/middleware/sessionAuth.js';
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
import { ConditionRunner } from '@/infrastructure/runners/ConditionRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';
import { CursorPlanRunner } from '@/infrastructure/runners/CursorPlanRunner.js';
import { CursorImplementRunner } from '@/infrastructure/runners/CursorImplementRunner.js';
import { CursorAgentSessionRegistry } from '@/infrastructure/sdk/CursorAgentSessionRegistry.js';
import { CursorPlanService } from '@/infrastructure/sdk/CursorPlanService.js';
import { CursorImplementService } from '@/infrastructure/sdk/CursorImplementService.js';
import { GitHubApiTransport } from '@/infrastructure/github/GitHubApiTransport.js';
import { GitHubUserRepositoryLister } from '@/infrastructure/github/GitHubUserRepositoryLister.js';
import { GitHubDefaultBranchReader } from '@/infrastructure/github/GitHubDefaultBranchReader.js';
import { GitHubOpenPullRequestLocator } from '@/infrastructure/github/GitHubOpenPullRequestLocator.js';
import type { RepositoryReader } from '@/model/source/RepositoryReader.js';
import { ListRepositoriesUseCaseImpl } from '@/application/ListRepositoriesUseCaseImpl.js';
import type { PlanService } from '@/model/plan/PlanService.js';
import type { ImplementService } from '@/model/implement/ImplementService.js';
import type { PlanRunner } from '@/model/runner/PlanRunner.js';
import type { ImplementRunner } from '@/model/runner/ImplementRunner.js';
import type { ReviewRunner } from '@/model/runner/ReviewRunner.js';
import type { NodeType } from '@/model/pipeline/NodeType.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';

const env = loadEnv();
const logger = createLogger();

const jobs = new InMemoryJobRepository();
const eventPublisher = new SseEventPublisher(logger);
const dispatcher = new JobEventDispatcher(jobs, eventPublisher);

const githubApi = new GitHubApiTransport(env.GITHUB_TOKEN);
const repositoryReader: RepositoryReader = new GitHubUserRepositoryLister(githubApi);
const defaultBranchReader = new GitHubDefaultBranchReader(githubApi);
const openPullRequestLocator = new GitHubOpenPullRequestLocator(githubApi);

const cursorSessions = new CursorAgentSessionRegistry({
  apiKey: env.CURSOR_API_KEY,
  defaultBranchReader,
  openPullRequestLocator,
  progress: eventPublisher,
  logger,
});

const planService: PlanService = new CursorPlanService(cursorSessions);
const implementService: ImplementService = new CursorImplementService(cursorSessions);

const planRunner: PlanRunner = new CursorPlanRunner(planService);
const implementRunner: ImplementRunner = new CursorImplementRunner(implementService);
const reviewRunner: ReviewRunner = new FakeReviewRunner();
const humanGateRunner: NodeRunner = new HumanGateRunner();

const runners = new Map<NodeType, NodeRunner>([
  ['plan', planRunner],
  ['implement', implementRunner],
  ['review', reviewRunner],
  ['humanGate', humanGateRunner],
  ['condition', new ConditionRunner()],
]);

const pipelineRunner = new PipelineRunner(runners);

const getJob = new GetJobUseCaseImpl(jobs);
const runJob = new RunJobUseCaseImpl(jobs, pipelineRunner, dispatcher);
const launcher = new BackgroundJobLauncher(runJob, logger, (jobId) => {
  cursorSessions.cancel(jobId);
  void cursorSessions.dispose(jobId);
});
const createJob = new CreateJobUseCaseImpl(dispatcher, launcher);
const listJobs = new ListJobsUseCaseImpl(jobs);
const approveHumanGate = new ApproveHumanGateUseCaseImpl(jobs, dispatcher, launcher);
const cancelJob = new CancelJobUseCaseImpl(jobs, dispatcher, launcher);
const streamJobEvents = new StreamJobEventsUseCaseImpl(eventPublisher, getJob);
const listRepositories = new ListRepositoriesUseCaseImpl(repositoryReader);

const auth = createAuth(env);
const sessionAuth = createSessionAuth(auth);
const authRoutes = toNodeHandler(auth);

const app = createApp({
  env,
  deps: {
    createJob,
    getJob,
    listJobs,
    approveHumanGate,
    cancelJob,
    streamJobEvents,
    listRepositories,
  },
  logger,
  authRoutes,
  sessionAuth,
});

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'Backend listening');
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'Shutdown initiated');
  eventPublisher.closeAll();
  await cursorSessions.disposeAll();
  server.close();
  await launcher.awaitAll();
  await closeAuthPool();
  process.exit(0);
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
