import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { PipelineExecutionContext } from '@/model/runner/PipelineExecutionContext.js';

export function updateLastOutput(
  job: Job,
  node: PipelineNode,
  ctx: PipelineExecutionContext,
): void {
  switch (node.type) {
    case 'plan':
      if (job.plan !== null) ctx.lastOutput = job.plan.markdown;
      break;
    case 'implement':
      if (job.pullRequest !== null) ctx.lastOutput = job.pullRequest.url;
      break;
    case 'review':
      if (job.review !== null) ctx.lastOutput = job.review.markdown;
      break;
    default:
      break;
  }
}
