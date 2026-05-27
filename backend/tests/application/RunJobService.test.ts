import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobUseCaseImpl } from '@/application/CreateJobUseCaseImpl.js';
import { RunJobUseCaseImpl } from '@/application/RunJobUseCaseImpl.js';
import { ApproveHumanGateUseCaseImpl } from '@/application/ApproveHumanGateUseCaseImpl.js';
import { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { JobConfig } from '@/model/job/JobConfig.js';
import type { PullRequest } from '@/model/source/PullRequest.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';
import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { ImplementRunner } from '@/model/runner/ImplementRunner.js';
import { DomainError } from '@/model/error/DomainError.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { FakeJobLauncher } from './fakes/FakeJobLauncher.js';
import { buildRunner } from './buildRunner.js';
import { buildPipeline, buildPipelineNoGate, makePlan, makePR, makeReview } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

class DeferredImplementRunner implements ImplementRunner {
  readonly nodeType = 'implement' as const;
  private resolvePullRequest: ((pullRequest: PullRequest) => void) | null = null;
  private markStarted: (() => void) | null = null;
  readonly started: Promise<void>;

  constructor() {
    this.started = new Promise((resolve) => {
      this.markStarted = resolve;
    });
  }

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.pullRequest !== null) return;
    if (job.plan === null) throw new DomainError('Cannot implement: plan is missing');
    if (this.markStarted === null) throw new Error('Start marker is missing');
    this.markStarted();
    const pullRequest = await new Promise<PullRequest>((resolve) => {
      this.resolvePullRequest = resolve;
    });
    job.recordPullRequest(pullRequest);
  }

  resolve(pullRequest: PullRequest): void {
    if (this.resolvePullRequest === null) throw new Error('Implement has not started');
    this.resolvePullRequest(pullRequest);
  }
}

class FailingPlanEventPublisher extends FakeEventPublisher {
  async dispatch(jobId: JobId, events: readonly DomainEvent[]): Promise<void> {
    if (events.some((event) => event.constructor.name === 'PlanProduced')) {
      throw new Error('Publisher is unavailable');
    }
    await super.dispatch(jobId, events);
  }
}

class FailsOnceOnJobCompletedPublisher extends FakeEventPublisher {
  private hasFailed = false;

  async dispatch(jobId: JobId, events: readonly DomainEvent[]): Promise<void> {
    const hasJobCompleted = events.some((event) => event.constructor.name === 'JobCompleted');
    if (hasJobCompleted && !this.hasFailed) {
      this.hasFailed = true;
      throw new Error('Publisher is unavailable');
    }
    await super.dispatch(jobId, events);
  }
}

describe('RunJobUseCaseImpl — golden path', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let launcher: FakeJobLauncher;
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runJobService: RunJobUseCaseImpl;
  let createJobService: CreateJobUseCaseImpl;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    launcher = new FakeJobLauncher();
    planRunner = new FakePlanRunner();
    implRunner = new FakeImplementRunner();
    reviewRunner = new FakeReviewRunner();
    planRunner.setResult(makePlan());
    implRunner.setResult(makePR());
    const runner = buildRunner(planRunner, implRunner, reviewRunner);
    const dispatcher = new JobEventDispatcher(jobs, publisher);
    runJobService = new RunJobUseCaseImpl(jobs, runner, dispatcher);
    createJobService = new CreateJobUseCaseImpl(dispatcher, launcher);
  });

  it('transitions Pending → Running → WaitingApproval when humanGateAfterPlan is true', async () => {
    const withGate: JobConfig = { humanGateAfterPlan: true, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipeline(),
      config: withGate,
    });

    await runJobService.execute({ jobId: job.id });

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.WaitingApproval)).toBe(true);

    const types = publisher.eventTypes;
    expect(types).toContain('JobCreated');
    expect(types).toContain('PlanProduced');
    expect(types).toContain('HumanApprovalRequested');
    expect(saved?.pullRequest).toBeNull();
  });

  it('resumes Running → Done after ApproveHumanGateService', async () => {
    const withGate: JobConfig = { humanGateAfterPlan: true, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipeline(),
      config: withGate,
    });

    await runJobService.execute({ jobId: job.id });

    const approveLauncher = new BackgroundJobLauncher(runJobService);
    const approveService = new ApproveHumanGateUseCaseImpl(
      jobs,
      new JobEventDispatcher(jobs, publisher),
      approveLauncher,
    );
    await approveService.execute({ jobId: job.id });
    await approveLauncher.awaitAll();

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Done)).toBe(true);

    const types = publisher.eventTypes;
    expect(types).toContain('JobApproved');
    expect(types).toContain('PullRequestOpened');
    expect(types).toContain('JobCompleted');
  });

  it('runs straight through to Done when humanGateAfterPlan: false', async () => {
    const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await runJobService.execute({ jobId: job.id });

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Done)).toBe(true);
  });

  it('dispatches plan events before implementation finishes', async () => {
    const deferredImpl = new DeferredImplementRunner();
    const runner = buildRunner(planRunner, deferredImpl, reviewRunner);
    runJobService = new RunJobUseCaseImpl(jobs, runner, new JobEventDispatcher(jobs, publisher));
    const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    const runPromise = runJobService.execute({ jobId: job.id });
    await deferredImpl.started;
    const eventTypesWhileImplementPending = publisher.eventTypes;
    deferredImpl.resolve(makePR());
    await runPromise;

    expect(eventTypesWhileImplementPending).toContain('PlanProduced');
    expect(eventTypesWhileImplementPending).not.toContain('PullRequestOpened');
  });

  it('keeps publication failures separate from pipeline failures', async () => {
    publisher = new FailingPlanEventPublisher();
    runJobService = new RunJobUseCaseImpl(
      jobs,
      buildRunner(planRunner, implRunner, reviewRunner),
      new JobEventDispatcher(jobs, publisher),
    );
    createJobService = new CreateJobUseCaseImpl(new JobEventDispatcher(jobs, publisher), launcher);
    const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await expect(runJobService.execute({ jobId: job.id })).rejects.toThrow(
      'Publisher is unavailable',
    );

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(false);
    expect(saved?.pullEvents().map((event) => event.constructor.name)).toContain('PlanProduced');
  });

  it('flushes retained terminal events before returning terminal', async () => {
    publisher = new FailsOnceOnJobCompletedPublisher();
    runJobService = new RunJobUseCaseImpl(
      jobs,
      buildRunner(planRunner, implRunner, reviewRunner),
      new JobEventDispatcher(jobs, publisher),
    );
    createJobService = new CreateJobUseCaseImpl(new JobEventDispatcher(jobs, publisher), launcher);
    const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await expect(runJobService.execute({ jobId: job.id })).rejects.toThrow(
      'Publisher is unavailable',
    );
    const retryResult = await runJobService.execute({ jobId: job.id });

    expect(retryResult.ok).toBe(false);
    if (!retryResult.ok) expect(retryResult.error).toBe('terminal');
    expect(publisher.eventTypes).toContain('JobCompleted');
    const saved = await jobs.findById(job.id);
    expect(saved?.pullEvents().map((event) => event.constructor.name)).not.toContain(
      'JobCompleted',
    );
  });

  it('handles reviewer flow: PlanProduced, PullRequestOpened, ReviewCompleted, JobCompleted', async () => {
    const review = makeReview();
    reviewRunner.setResult(review);
    const withReviewer: JobConfig = { humanGateAfterPlan: false, reviewer: { model: 'opus-4.7' } };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipeline(true),
      config: withReviewer,
    });

    await runJobService.execute({ jobId: job.id });

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Done)).toBe(true);

    const types = publisher.eventTypes;
    expect(types).toContain('PlanProduced');
    expect(types).toContain('PullRequestOpened');
    expect(types).toContain('ReviewCompleted');
    expect(types).toContain('JobCompleted');
  });

  it('non-fatal reviewer failure: ReviewFailed event emitted, job still reaches Done', async () => {
    reviewRunner.setShouldThrow(true);
    const withReviewer: JobConfig = { humanGateAfterPlan: false, reviewer: { model: 'opus-4.7' } };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipeline(true),
      config: withReviewer,
    });

    await runJobService.execute({ jobId: job.id });

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Done)).toBe(true);

    const types = publisher.eventTypes;
    expect(types).toContain('ReviewFailed');
    expect(types).toContain('JobCompleted');
  });
});
