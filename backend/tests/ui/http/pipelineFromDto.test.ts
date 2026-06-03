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

  it('rejects condition node type at zod layer', () => {
    const badBody = {
      nodes: [
        {
          id: 'c',
          type: 'condition',
          config: { expression: 'true', trueBranch: 'a', falseBranch: 'b' },
        },
      ],
      edges: [] as [string, string][],
    };
    expect(() => pipelineDtoSchema.parse(badBody)).toThrow();
  });
});
