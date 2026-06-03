import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { PipelineDto } from '@/ui/http/dto/PipelineDto.js';

export function pipelineFromDto(dto: PipelineDto): Pipeline {
  const nodes = dto.nodes.map((n) => {
    if (n.type === 'review') {
      return new PipelineNode(n.id, n.type, { model: n.config.model });
    }
    return new PipelineNode(n.id, n.type);
  });
  return Pipeline.create(nodes, [...dto.edges]);
}
