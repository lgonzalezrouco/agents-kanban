import { describe, it, expect } from 'vitest';
import { Job } from '@/model/job/Job.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { isPipelineNodeSatisfied } from '@/model/runner/pipelineNodeSatisfied.js';
import { makePlan, makePR } from '../../application/helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

describe('isPipelineNodeSatisfied', () => {
  it('plan satisfied when plan recorded', () => {
    const pipeline = Pipeline.create(
      [new PipelineNode('plan-1', 'plan'), new PipelineNode('impl-1', 'implement')],
      [['plan-1', 'impl-1']],
    );
    const job = Job.create('t', repo, pipeline);
    job.start();
    expect(isPipelineNodeSatisfied(job, pipeline.nodes[0]!)).toBe(false);
    job.recordPlan(makePlan());
    expect(isPipelineNodeSatisfied(job, pipeline.nodes[0]!)).toBe(true);
  });

  it('condition satisfied when outcome recorded', () => {
    const pipeline = Pipeline.create(
      [
        new PipelineNode('plan-1', 'plan'),
        new PipelineNode('cond', 'condition', {
          expression: 'true',
          trueBranch: 'impl-1',
          falseBranch: 'review-1',
        }),
        new PipelineNode('impl-1', 'implement'),
        new PipelineNode('review-1', 'review', { model: 'opus-4.7' }),
      ],
      [
        ['plan-1', 'cond'],
        ['cond', 'impl-1'],
        ['cond', 'review-1'],
      ],
    );
    const job = Job.create('t', repo, pipeline);
    job.start();
    const cond = pipeline.nodes.find((n) => n.type === 'condition');
    if (!cond) throw new Error('missing cond');
    expect(isPipelineNodeSatisfied(job, cond)).toBe(false);
    job.recordConditionOutcome('cond', 'impl-1');
    expect(isPipelineNodeSatisfied(job, cond)).toBe(true);
  });

  it('implement satisfied when pull request recorded', () => {
    const pipeline = Pipeline.create(
      [new PipelineNode('plan-1', 'plan'), new PipelineNode('impl-1', 'implement')],
      [['plan-1', 'impl-1']],
    );
    const job = Job.create('t', repo, pipeline);
    job.start();
    job.recordPlan(makePlan());
    const impl = pipeline.nodes[1]!;
    expect(isPipelineNodeSatisfied(job, impl)).toBe(false);
    job.recordPullRequest(makePR());
    expect(isPipelineNodeSatisfied(job, impl)).toBe(true);
  });
});
