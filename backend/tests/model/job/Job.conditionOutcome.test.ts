import { describe, it, expect } from 'vitest';
import { Job } from '@/model/job/Job.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { DomainError } from '@/model/error/DomainError.js';

const repo = RepositoryUrl.from('owner', 'repo');

describe('Job condition outcomes', () => {
  it('records and reads condition branch target', () => {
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
    const job = Job.create('task', repo, pipeline);
    job.start();
    expect(job.conditionOutcome('cond')).toBeUndefined();
    job.recordConditionOutcome('cond', 'impl-1');
    expect(job.conditionOutcome('cond')).toBe('impl-1');
  });

  it('rejects recording outcome for unknown node id', () => {
    const pipeline = Pipeline.create(
      [new PipelineNode('plan-1', 'plan'), new PipelineNode('impl-1', 'implement')],
      [['plan-1', 'impl-1']],
    );
    const job = Job.create('task', repo, pipeline);
    job.start();
    expect(() => job.recordConditionOutcome('missing', 'impl-1')).toThrow(DomainError);
  });
});
