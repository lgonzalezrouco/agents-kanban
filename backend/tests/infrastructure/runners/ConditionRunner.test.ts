import { describe, it, expect, vi } from 'vitest';
import { Job } from '@/model/job/Job.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { ConditionRunner } from '@/infrastructure/runners/ConditionRunner.js';
import { createPipelineExecutionContext } from '@/model/runner/PipelineExecutionContext.js';
import * as sandbox from '@/infrastructure/runners/ConditionExpressionSandbox.js';

const repo = RepositoryUrl.from('owner', 'repo');

function branchingPipeline() {
  return Pipeline.create(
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
}

describe('ConditionRunner', () => {
  it('records outcome and sets chosenTargetId from sandbox result', async () => {
    vi.spyOn(sandbox, 'evaluateConditionExpression').mockReturnValue(true);
    const pipeline = branchingPipeline();
    const job = Job.create('t', repo, pipeline);
    job.start();
    const ctx = createPipelineExecutionContext();
    const condNode = pipeline.nodes.find((n) => n.id === 'cond');
    if (!condNode) throw new Error('missing cond node');
    await new ConditionRunner().run(job, condNode, undefined, ctx);
    expect(job.conditionOutcome('cond')).toBe('impl-1');
    expect(ctx.chosenTargetId).toBe('impl-1');
    vi.restoreAllMocks();
  });

  it('reuses stored outcome without calling sandbox', async () => {
    const evaluateSpy = vi.spyOn(sandbox, 'evaluateConditionExpression');
    const pipeline = branchingPipeline();
    const job = Job.create('t', repo, pipeline);
    job.start();
    job.recordConditionOutcome('cond', 'review-1');
    const ctx = createPipelineExecutionContext();
    const condNode = pipeline.nodes.find((n) => n.id === 'cond');
    if (!condNode) throw new Error('missing cond node');
    await new ConditionRunner().run(job, condNode, undefined, ctx);
    expect(evaluateSpy).not.toHaveBeenCalled();
    expect(ctx.chosenTargetId).toBe('review-1');
    evaluateSpy.mockRestore();
  });
});
