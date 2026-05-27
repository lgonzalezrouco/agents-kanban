import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '@/application/CreateJobService.js';
import { RunJobService } from '@/application/RunJobService.js';
import { ApproveHumanGateService } from '@/application/ApproveHumanGateService.js';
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
import { FakePlanRunner } from './fakes/FakePlanRunner.js';
import { FakeImplementRunner } from './fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from './fakes/FakeReviewRunner.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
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

describe('RunJobService — golden path', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runJobService: RunJobService;
  let createJobService: CreateJobService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    planRunner = new FakePlanRunner();
    implRunner = new FakeImplementRunner();
    reviewRunner = new FakeReviewRunner();
    planRunner.setResult(makePlan());
    implRunner.setResult(makePR());
    const runner = buildRunner(planRunner, implRunner, reviewRunner);
    const dispatcher = new JobEventDispatcher(jobs, publisher);
    runJobService = new RunJobService(jobs, runner, dispatcher);
    createJobService = new CreateJobService(dispatcher);
  });

  it('transitions Pending → Running → WaitingApproval when humanGateAfterPlan is true', async () => {
    const withGate: JobConfig = { humanGateAfterPlan: true, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipeline(),
      config: withGate,
    });

    await runJobService.execute(job.id);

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

    await runJobService.execute(job.id);

    const approveService = new ApproveHumanGateService(
      jobs,
      new JobEventDispatcher(jobs, publisher),
      runJobService,
    );
    await approveService.execute(job.id);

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

    await runJobService.execute(job.id);

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Done)).toBe(true);
  });

  it('dispatches plan events before implementation finishes', async () => {
    const deferredImpl = new DeferredImplementRunner();
    const runner = buildRunner(planRunner, deferredImpl, reviewRunner);
    runJobService = new RunJobService(jobs, runner, new JobEventDispatcher(jobs, publisher));
    const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    const runPromise = runJobService.execute(job.id);
    await deferredImpl.started;
    const eventTypesWhileImplementPending = publisher.eventTypes;
    deferredImpl.resolve(makePR());
    await runPromise;

    expect(eventTypesWhileImplementPending).toContain('PlanProduced');
    expect(eventTypesWhileImplementPending).not.toContain('PullRequestOpened');
  });

  it('keeps publication failures separate from pipeline failures', async () => {
    publisher = new FailingPlanEventPublisher();
    runJobService = new RunJobService(
      jobs,
      buildRunner(planRunner, implRunner, reviewRunner),
      new JobEventDispatcher(jobs, publisher),
    );
    createJobService = new CreateJobService(new JobEventDispatcher(jobs, publisher));
    const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await expect(runJobService.execute(job.id)).rejects.toThrow('Publisher is unavailable');

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(false);
    expect(saved?.pullEvents().map((event) => event.constructor.name)).toContain('PlanProduced');
  });

  it('flushes retained terminal events before returning terminal', async () => {
    publisher = new FailsOnceOnJobCompletedPublisher();
    runJobService = new RunJobService(
      jobs,
      buildRunner(planRunner, implRunner, reviewRunner),
      new JobEventDispatcher(jobs, publisher),
    );
    createJobService = new CreateJobService(new JobEventDispatcher(jobs, publisher));
    const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await expect(runJobService.execute(job.id)).rejects.toThrow('Publisher is unavailable');
    const retryResult = await runJobService.execute(job.id);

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

    await runJobService.execute(job.id);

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

    await runJobService.execute(job.id);

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Done)).toBe(true);

    const types = publisher.eventTypes;
    expect(types).toContain('ReviewFailed');
    expect(types).toContain('JobCompleted');
  });
});
