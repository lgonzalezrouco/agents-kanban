import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';

export function isPipelineNodeSatisfied(job: Job, node: PipelineNode): boolean {
  switch (node.type) {
    case 'plan':
      return job.plan !== null;
    case 'humanGate':
      return job.humanGateApproved || job.pullRequest !== null;
    case 'implement':
      return job.pullRequest !== null;
    case 'review':
      return job.review !== null;
    case 'condition':
      return job.conditionOutcome(node.id) !== undefined;
    default:
      return false;
  }
}
