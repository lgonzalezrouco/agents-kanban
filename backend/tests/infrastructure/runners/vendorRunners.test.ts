import { describe, expect, it } from 'vitest';
import { CursorPlanRunner } from '../../../src/infrastructure/runners/CursorPlanRunner.js';
import { CursorImplementRunner } from '../../../src/infrastructure/runners/CursorImplementRunner.js';
import { VendorReviewRunner } from '../../../src/infrastructure/runners/VendorReviewRunner.js';
import { Job } from '../../../src/model/job/Job.js';
import { JobStatus } from '../../../src/model/job/JobStatus.js';
import type { PipelineNode } from '../../../src/model/pipeline/PipelineNode.js';
import { Plan } from '../../../src/model/plan/Plan.js';
import { Review } from '../../../src/model/review/Review.js';
import { Branch } from '../../../src/model/source/Branch.js';
import { PullRequest } from '../../../src/model/source/PullRequest.js';
import { RepositoryUrl } from '../../../src/model/source/RepositoryUrl.js';
import { buildPipeline, buildPipelineNoGate } from '../../application/helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

function requiredNode(nodes: readonly PipelineNode[], index: number): PipelineNode {
  const node = nodes[index];
  if (!node) throw new Error(`test setup: missing node ${index}`);
  return node;
}

describe('vendor runner adapters', () => {
  it('CursorPlanRunner records plans through the PlanRunner port', async () => {
    const runner = new CursorPlanRunner(async () => new Plan('## Plan', new Date()));
    const job = Job.create('task', repo, buildPipelineNoGate());
    job.start();

    await runner.run(job, requiredNode(job.pipeline.executionPlan().order(), 0));

    expect(job.plan?.markdown).toBe('## Plan');
  });

  it('CursorImplementRunner records pull requests through the ImplementRunner port', async () => {
    const runner = new CursorImplementRunner(async () =>
      PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x')),
    );
    const job = Job.create('task', repo, buildPipelineNoGate());
    job.start();
    job.recordPlan(new Plan('## Plan', new Date()));

    await runner.run(job, requiredNode(job.pipeline.executionPlan().order(), 1));

    expect(job.pullRequest?.url).toBe('https://github.com/owner/repo/pull/1');
  });

  it('VendorReviewRunner (Anthropic callback) records review through the ReviewRunner port', async () => {
    const job = Job.create('task', repo, buildPipeline(true), {
      humanGateAfterPlan: false,
      reviewer: { model: 'opus-4.7' },
    });
    job.start();
    job.recordPlan(new Plan('## Plan', new Date()));
    job.recordPullRequest(
      PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x')),
    );

    const runner = new VendorReviewRunner(async () => new Review('LGTM', 'opus-4.7', new Date()));
    await runner.run(job, requiredNode(job.pipeline.executionPlan().order(), 2));

    expect(job.review?.markdown).toBe('LGTM');
    expect(job.status.equals(JobStatus.Reviewing)).toBe(true);
  });

  it('VendorReviewRunner (OpenAI callback) records review through the ReviewRunner port', async () => {
    const job = Job.create('task', repo, buildPipeline(true), {
      humanGateAfterPlan: false,
      reviewer: { model: 'opus-4.7' },
    });
    job.start();
    job.recordPlan(new Plan('## Plan', new Date()));
    job.recordPullRequest(
      PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x')),
    );

    const runner = new VendorReviewRunner(async () => new Review('OK', 'sonnet-4.6', new Date()));
    await runner.run(job, requiredNode(job.pipeline.executionPlan().order(), 2));

    expect(job.review?.markdown).toBe('OK');
    expect(job.status.equals(JobStatus.Reviewing)).toBe(true);
  });
});
