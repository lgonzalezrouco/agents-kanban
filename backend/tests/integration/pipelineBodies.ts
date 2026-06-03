import { defaultPipelineDto } from '@/model/pipeline/buildDefaultPipeline.js';

export { defaultPipelineDto };

export function pipelineNoGateDto(): {
  nodes: { id: string; type: string }[];
  edges: [string, string][];
} {
  return {
    nodes: [
      { id: 'plan', type: 'plan' },
      { id: 'implement', type: 'implement' },
    ],
    edges: [['plan', 'implement']],
  };
}
