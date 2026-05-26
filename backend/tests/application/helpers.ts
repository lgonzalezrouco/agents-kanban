import { Pipeline } from '../../src/model/pipeline/Pipeline.js';
import { PipelineNode } from '../../src/model/pipeline/PipelineNode.js';
import { Plan } from '../../src/model/plan/Plan.js';
import { PullRequest } from '../../src/model/source/PullRequest.js';
import { Branch } from '../../src/model/source/Branch.js';
import { Review } from '../../src/model/review/Review.js';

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
    nodes.push(new PipelineNode('review-1', 'review'));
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
