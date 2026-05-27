import type { NodeType } from '@/model/pipeline/NodeType.js';
import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';

export interface NodeRunner {
  readonly nodeType: NodeType;
  run(job: Job, node: PipelineNode, signal?: AbortSignal): Promise<void>;
}
