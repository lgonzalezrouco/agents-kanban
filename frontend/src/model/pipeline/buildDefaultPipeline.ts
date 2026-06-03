import type { PipelineDto } from '@/model/pipeline/pipelineDto.js';

export function buildDefaultPipeline(): PipelineDto {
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
