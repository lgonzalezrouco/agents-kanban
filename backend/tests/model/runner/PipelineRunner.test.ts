import { beforeEach, describe, expect, it } from 'vitest';
import { PipelineRunner } from '../../../src/model/runner/PipelineRunner.js';
import { Job } from '../../../src/model/job/Job.js';
import { JobStatus } from '../../../src/model/job/JobStatus.js';
import { RepositoryUrl } from '../../../src/model/source/RepositoryUrl.js';
import { Plan } from '../../../src/model/plan/Plan.js';
import { PullRequest } from '../../../src/model/source/PullRequest.js';
import { Branch } from '../../../src/model/source/Branch.js';
import { DomainError } from '../../../src/shared/errors.js';
import type { JobConfig } from '../../../src/model/job/JobConfig.js';
import { FakePlanExecutor } from '../../application/fakes/FakePlanExecutor.js';
import { FakeImplementExecutor } from '../../application/fakes/FakeImplementExecutor.js';
import { FakeReviewExecutor } from '../../application/fakes/FakeReviewExecutor.js';
import { buildRunner } from '../../application/buildRunner.js';
import { buildPipeline, buildPipelineNoGate } from '../../application/helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

function makePlan(): Plan {
  return new Plan('## Plan\n\nStep 1', new Date());
}

function makePR(): PullRequest {
  return PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x'));
}

const noGateNoReviewer: JobConfig = { humanGateAfterPlan: false, reviewer: null };
const withGate: JobConfig = { humanGateAfterPlan: true, reviewer: null };

describe('PipelineRunner', () => {
  let planExec: FakePlanExecutor;
  let implExec: FakeImplementExecutor;
  let reviewExec: FakeReviewExecutor;
  let runner: PipelineRunner;

  beforeEach(() => {
    planExec = new FakePlanExecutor();
    implExec = new FakeImplementExecutor();
    reviewExec = new FakeReviewExecutor();
    runner = buildRunner(planExec, implExec, reviewExec);
    planExec.setResult(makePlan());
    implExec.setResult(makePR());
  });

  it('walks nodes in execution-plan order: plan → humanGate → implement when humanGateAfterPlan is false', async () => {
    const job = Job.create('task', repo, buildPipelineNoGate(), noGateNoReviewer);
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
    const job = Job.create('task', repo, buildPipelineNoGate(), noGateNoReviewer);
    job.start();

    await expect(emptyRunner.run(job)).rejects.toThrow(DomainError);
  });

  it('exits early when job enters WaitingApproval after plan + gate', async () => {
    const job = Job.create('task', repo, buildPipeline(), withGate);
    job.start();

    await runner.run(job);

    expect(job.status.equals(JobStatus.WaitingApproval)).toBe(true);
    // ImplementRunner should NOT have been called
    expect(job.pullRequest).toBeNull();
  });

  it('exits early when job is already Failed before running', async () => {
    const job = Job.create('task', repo, buildPipelineNoGate(), noGateNoReviewer);
    job.fail({ message: 'pre-failed', code: 'Unknown' });

    // Should not throw, just exit early
    await runner.run(job);

    // plan should not have been set since we exited early
    expect(job.plan).toBeNull();
    expect(job.status.equals(JobStatus.Failed)).toBe(true);
  });
});
