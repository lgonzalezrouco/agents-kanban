import { describe, expect, it } from 'vitest';
import { CursorPlanRunner } from '@/infrastructure/runners/CursorPlanRunner.js';
import { CursorImplementRunner } from '@/infrastructure/runners/CursorImplementRunner.js';
import type { PlanService } from '@/model/plan/PlanService.js';
import type { ImplementService } from '@/model/implement/ImplementService.js';
import { VendorReviewRunner } from '@/infrastructure/runners/VendorReviewRunner.js';
import { Job } from '@/model/job/Job.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { Plan } from '@/model/plan/Plan.js';
import { Review } from '@/model/review/Review.js';
import { Branch } from '@/model/source/Branch.js';
import { PullRequest } from '@/model/source/PullRequest.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { buildPipeline, buildPipelineNoGate } from '../../application/helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

function requiredNode(nodes: readonly PipelineNode[], index: number): PipelineNode {
  const node = nodes[index];
  if (!node) throw new Error(`test setup: missing node ${index}`);
  return node;
}

describe('vendor runner adapters', () => {
  it('CursorPlanRunner records plans through the PlanRunner port', async () => {
    const planService: PlanService = {
      producePlan: async () => new Plan('## Plan', new Date()),
    };
    const runner = new CursorPlanRunner(planService);
    const job = Job.create('task', repo, buildPipelineNoGate());
    job.start();

    await runner.run(job, requiredNode(job.pipeline.executionPlan().order(), 0));

    expect(job.plan?.markdown).toBe('## Plan');
  });

  it('CursorImplementRunner records pull requests through the ImplementRunner port', async () => {
    const implementService: ImplementService = {
      implementPlan: async () =>
        PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x')),
    };
    const runner = new CursorImplementRunner(implementService);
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
