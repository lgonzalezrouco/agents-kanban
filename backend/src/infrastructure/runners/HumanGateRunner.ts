import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';

export class HumanGateRunner implements NodeRunner {
  readonly nodeType = 'humanGate' as const;

  run(job: Job, _node: PipelineNode): Promise<void> {
    if (!job.config.humanGateAfterPlan) return Promise.resolve();
    if (job.plan === null) return Promise.resolve();
    if (job.pullRequest !== null) return Promise.resolve();
    if (job.humanGateApproved) return Promise.resolve();
    job.requestApproval();
    return Promise.resolve();
  }
}
