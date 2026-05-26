import type { NodeType } from '../pipeline/NodeType.js';
import type { Job } from '../job/Job.js';
import type { PipelineNode } from '../pipeline/PipelineNode.js';

export interface NodeRunner {
  readonly nodeType: NodeType;
  run(job: Job, node: PipelineNode): Promise<void>;
}
