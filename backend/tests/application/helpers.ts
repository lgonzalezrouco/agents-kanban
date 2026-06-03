import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { Plan } from '@/model/plan/Plan.js';
import { PullRequest } from '@/model/source/PullRequest.js';
import { Branch } from '@/model/source/Branch.js';
import { Review } from '@/model/review/Review.js';

export function makePlan(): Plan {
  return new Plan('## Plan\n\nStep 1', new Date());
}

export function makePR(): PullRequest {
  return PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x'));
}

export function makeReview(): Review {
  return new Review('LGTM', 'opus-4.7', new Date());
}

export function buildPipeline(includeReview = false): Pipeline {
  const nodes: PipelineNode[] = [
    new PipelineNode('plan-1', 'plan'),
    new PipelineNode('gate-1', 'humanGate'),
    new PipelineNode('impl-1', 'implement'),
  ];
  if (includeReview) {
    nodes.push(new PipelineNode('review-1', 'review', { model: 'opus-4.7' }));
  }
  return Pipeline.create(nodes, [
    ['plan-1', 'gate-1'],
    ['gate-1', 'impl-1'],
    ...(includeReview ? [['impl-1', 'review-1'] as [string, string]] : []),
  ]);
}

export function buildPipelineNoGate(): Pipeline {
  return Pipeline.create(
    [new PipelineNode('plan-1', 'plan'), new PipelineNode('impl-1', 'implement')],
    [['plan-1', 'impl-1']],
  );
}

export function buildBranchingPipeline(): Pipeline {
  return Pipeline.create(
    [
      new PipelineNode('plan-1', 'plan'),
      new PipelineNode('cond', 'condition', {
        expression: 'true',
        trueBranch: 'review-1',
        falseBranch: 'impl-1',
      }),
      new PipelineNode('review-1', 'review', { model: 'opus-4.7' }),
      new PipelineNode('impl-1', 'implement'),
    ],
    [
      ['plan-1', 'cond'],
      ['cond', 'review-1'],
      ['cond', 'impl-1'],
    ],
  );
}

export function buildPipelineWithReview(): Pipeline {
  return Pipeline.create(
    [
      new PipelineNode('plan-1', 'plan'),
      new PipelineNode('impl-1', 'implement'),
      new PipelineNode('review-1', 'review', { model: 'opus-4.7' }),
    ],
    [
      ['plan-1', 'impl-1'],
      ['impl-1', 'review-1'],
    ],
  );
}
