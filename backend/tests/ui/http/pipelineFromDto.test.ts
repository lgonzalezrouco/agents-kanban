import { describe, it, expect } from 'vitest';
import { pipelineDtoSchema } from '@/ui/http/dto/PipelineDto.js';
import { pipelineFromDto } from '@/ui/http/dto/pipelineFromDto.js';
import { defaultPipelineDto } from '@/model/pipeline/buildDefaultPipeline.js';

describe('pipelineFromDto', () => {
  it('maps valid default pipeline DTO to domain Pipeline', () => {
    const dto = defaultPipelineDto();
    const parsed = pipelineDtoSchema.parse(dto);
    const pipeline = pipelineFromDto(parsed);

    expect(pipeline.nodes.map((n) => n.id)).toEqual(['plan', 'humanGate', 'implement']);
    expect(pipeline.nodes.map((n) => n.type)).toEqual(['plan', 'humanGate', 'implement']);
    expect(pipeline.edges).toEqual([
      ['plan', 'humanGate'],
      ['humanGate', 'implement'],
    ]);
  });

  it('maps review node with config.model', () => {
    const dto = pipelineDtoSchema.parse({
      nodes: [
        { id: 'plan', type: 'plan' },
        { id: 'implement', type: 'implement' },
        { id: 'review', type: 'review', config: { model: 'opus-4.7' } },
      ],
      edges: [
        ['plan', 'implement'],
        ['implement', 'review'],
      ],
    });
    const pipeline = pipelineFromDto(dto);
    const reviewNode = pipeline.nodes.find((n) => n.id === 'review');
    expect(reviewNode?.config).toEqual({ model: 'opus-4.7' });
  });

  it('maps condition node with branch config', () => {
    const dto = pipelineDtoSchema.parse({
      nodes: [
        { id: 'plan', type: 'plan' },
        {
          id: 'cond',
          type: 'condition',
          config: { expression: 'true', trueBranch: 'implement', falseBranch: 'review' },
        },
        { id: 'implement', type: 'implement' },
        { id: 'review', type: 'review', config: { model: 'opus-4.7' } },
      ],
      edges: [
        ['plan', 'cond'],
        ['cond', 'implement'],
        ['cond', 'review'],
      ],
    });
    const pipeline = pipelineFromDto(dto);
    const cond = pipeline.nodes.find((n) => n.id === 'cond');
    expect(cond?.config).toEqual({
      expression: 'true',
      trueBranch: 'implement',
      falseBranch: 'review',
    });
  });
});
