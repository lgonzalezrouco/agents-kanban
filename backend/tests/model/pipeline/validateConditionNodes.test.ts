import { describe, it, expect } from 'vitest';
import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { DomainError } from '@/model/error/DomainError.js';

function branchingNodes() {
  return [
    new PipelineNode('plan-1', 'plan'),
    new PipelineNode('cond', 'condition', {
      expression: 'true',
      trueBranch: 'review-1',
      falseBranch: 'impl-1',
    }),
    new PipelineNode('review-1', 'review', { model: 'opus-4.7' }),
    new PipelineNode('impl-1', 'implement'),
  ];
}

describe('validateConditionNodes', () => {
  it('accepts condition with exactly two outgoing edges to branch targets', () => {
    const p = Pipeline.create(branchingNodes(), [
      ['plan-1', 'cond'],
      ['cond', 'review-1'],
      ['cond', 'impl-1'],
    ]);
    expect(p.hasNodeType('condition')).toBe(true);
  });

  it('rejects condition with one outgoing edge', () => {
    expect(() =>
      Pipeline.create(branchingNodes(), [
        ['plan-1', 'cond'],
        ['cond', 'impl-1'],
      ]),
    ).toThrow(DomainError);
  });

  it('rejects when edge target not listed in config branches', () => {
    expect(() =>
      Pipeline.create(branchingNodes(), [
        ['plan-1', 'cond'],
        ['cond', 'review-1'],
        ['cond', 'plan-1'],
      ]),
    ).toThrow(DomainError);
  });
});
