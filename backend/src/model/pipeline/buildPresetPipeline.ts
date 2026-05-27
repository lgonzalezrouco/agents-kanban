import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';

export interface PipelineOptions {
  readonly humanGate: boolean;
  readonly reviewer: { readonly model: string } | null;
}

export function buildPresetPipeline(options: PipelineOptions): Pipeline {
  const nodes: PipelineNode[] = [new PipelineNode('plan', 'plan')];
  const edges: [string, string][] = [];

  if (options.humanGate) {
    nodes.push(new PipelineNode('humanGate', 'humanGate'));
    edges.push(['plan', 'humanGate']);
    nodes.push(new PipelineNode('implement', 'implement'));
    edges.push(['humanGate', 'implement']);
  } else {
    nodes.push(new PipelineNode('implement', 'implement'));
    edges.push(['plan', 'implement']);
  }

  if (options.reviewer !== null) {
    nodes.push(new PipelineNode('review', 'review'));
    edges.push(['implement', 'review']);
  }

  return Pipeline.create(nodes, edges);
}
