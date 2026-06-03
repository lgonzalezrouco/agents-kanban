import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PipelineRunner } from '@/model/runner/PipelineRunner.js';
import { Job } from '@/model/job/Job.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { DomainError } from '@/model/error/DomainError.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';
import type { NodeType } from '@/model/pipeline/NodeType.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { ConditionRunner } from '@/infrastructure/runners/ConditionRunner.js';
import { buildRunner } from '../../application/buildRunner.js';
import {
  buildBranchingPipeline,
  buildPipeline,
  buildPipelineNoGate,
  makePlan,
  makePR,
  makeReview,
} from '../../application/helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

describe('PipelineRunner', () => {
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runner: PipelineRunner;

  beforeEach(() => {
    planRunner = new FakePlanRunner();
    implRunner = new FakeImplementRunner();
    reviewRunner = new FakeReviewRunner();
    runner = buildRunner(planRunner, implRunner, reviewRunner);
    planRunner.setResult(makePlan());
    implRunner.setResult(makePR());
  });

  it('walks nodes in execution-plan order: plan → implement', async () => {
    const job = Job.create('task', repo, buildPipelineNoGate());
    job.start();

    await runner.run(job);

    expect(job.plan).not.toBeNull();
    expect(job.pullRequest).not.toBeNull();
    // Still Running after pipeline (service will call finish)
    expect(job.status.equals(JobStatus.Running)).toBe(true);
  });

  it('throws DomainError when a node type has no registered runner', async () => {
    // Build a runner with no runners registered
    const emptyRunner = new PipelineRunner(new Map());
    const job = Job.create('task', repo, buildPipelineNoGate());
    job.start();

    await expect(emptyRunner.run(job)).rejects.toThrow(DomainError);
  });

  it('exits early when job enters WaitingApproval after plan + gate', async () => {
    const job = Job.create('task', repo, buildPipeline());
    job.start();

    await runner.run(job);

    expect(job.status.equals(JobStatus.WaitingApproval)).toBe(true);
    // ImplementRunner should NOT have been called
    expect(job.pullRequest).toBeNull();
  });

  it('runs only the taken branch after condition', async () => {
    const planRunnerLocal = new FakePlanRunner();
    const implRunnerLocal = new FakeImplementRunner();
    const reviewRunnerLocal = new FakeReviewRunner();
    const implSpy = vi.spyOn(implRunnerLocal, 'run');
    const reviewSpy = vi.spyOn(reviewRunnerLocal, 'run');
    const runners = new Map<NodeType, NodeRunner>([
      ['plan', planRunnerLocal],
      ['implement', implRunnerLocal],
      ['review', reviewRunnerLocal],
      ['condition', new ConditionRunner()],
    ]);
    const branchingRunner = new PipelineRunner(runners);
    planRunnerLocal.setResult(makePlan());
    implRunnerLocal.setResult(makePR());
    reviewRunnerLocal.setResult(makeReview());

    const job = Job.create('task', repo, buildBranchingPipeline());
    job.start();
    await branchingRunner.run(job);

    expect(reviewSpy).toHaveBeenCalled();
    expect(implSpy).not.toHaveBeenCalled();
  });

  it('exits early when job is already Failed before running', async () => {
    const job = Job.create('task', repo, buildPipelineNoGate());
    job.fail({ message: 'pre-failed', code: 'Unknown' });

    // Should not throw, just exit early
    await runner.run(job);

    // plan should not have been set since we exited early
    expect(job.plan).toBeNull();
    expect(job.status.equals(JobStatus.Failed)).toBe(true);
  });
});
