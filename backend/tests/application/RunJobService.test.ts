import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { RunJobService } from '../../src/application/RunJobService.js';
import { ApproveHumanGateService } from '../../src/application/ApproveHumanGateService.js';
import { JobStatus } from '../../src/model/job/JobStatus.js';
import { RepositoryUrl } from '../../src/model/source/RepositoryUrl.js';
import { Plan } from '../../src/model/plan/Plan.js';
import { PullRequest } from '../../src/model/source/PullRequest.js';
import { Branch } from '../../src/model/source/Branch.js';
import { Review } from '../../src/model/review/Review.js';
import type { JobConfig } from '../../src/model/job/JobConfig.js';
import { FakePlanExecutor } from './fakes/FakePlanExecutor.js';
import { FakeImplementExecutor } from './fakes/FakeImplementExecutor.js';
import { FakeReviewExecutor } from './fakes/FakeReviewExecutor.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { buildRunner } from './buildRunner.js';
import { buildPipeline, buildPipelineNoGate } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

function makePlan(): Plan {
  return new Plan('## Plan\n\nStep 1', new Date());
}

function makePR(): PullRequest {
  return PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x'));
}

function makeReview(): Review {
  return new Review('LGTM', 'opus-4.7', new Date());
}

describe('RunJobService — golden path', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let planExec: FakePlanExecutor;
  let implExec: FakeImplementExecutor;
  let reviewExec: FakeReviewExecutor;
  let runJobService: RunJobService;
  let createJobService: CreateJobService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    planExec = new FakePlanExecutor();
    implExec = new FakeImplementExecutor();
    reviewExec = new FakeReviewExecutor();
    planExec.setResult(makePlan());
    implExec.setResult(makePR());
    const runner = buildRunner(planExec, implExec, reviewExec);
    runJobService = new RunJobService(jobs, runner, publisher);
    createJobService = new CreateJobService(jobs, publisher);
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

    const approveService = new ApproveHumanGateService(jobs, publisher, runJobService);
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

  it('handles reviewer flow: PlanProduced, PullRequestOpened, ReviewCompleted, JobCompleted', async () => {
    const review = makeReview();
    reviewExec.setResult(review);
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
    reviewExec.setShouldThrow(true);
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
