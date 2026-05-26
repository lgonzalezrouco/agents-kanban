import { Pipeline } from '../../src/model/pipeline/Pipeline.js';
import { PipelineNode } from '../../src/model/pipeline/PipelineNode.js';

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
