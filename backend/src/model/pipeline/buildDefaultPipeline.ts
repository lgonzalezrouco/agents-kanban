import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';

export function buildDefaultPipeline(): Pipeline {
  return Pipeline.create(
    [
      new PipelineNode('plan', 'plan'),
      new PipelineNode('humanGate', 'humanGate'),
      new PipelineNode('implement', 'implement'),
    ],
    [
      ['plan', 'humanGate'],
      ['humanGate', 'implement'],
    ],
  );
}

export function defaultPipelineDto(): {
  nodes: { id: string; type: string }[];
  edges: [string, string][];
} {
  return {
    nodes: [
      { id: 'plan', type: 'plan' },
      { id: 'humanGate', type: 'humanGate' },
      { id: 'implement', type: 'implement' },
    ],
    edges: [
      ['plan', 'humanGate'],
      ['humanGate', 'implement'],
    ],
  };
}
