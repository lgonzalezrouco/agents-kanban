import type { NodeRunner } from '../NodeRunner.js';
import type { Job } from '../../job/Job.js';
import type { PipelineNode } from '../../pipeline/PipelineNode.js';

export class HumanGateRunner implements NodeRunner {
  readonly nodeType = 'humanGate' as const;

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (!job.config.humanGateAfterPlan) return;
    if (job.plan === null) return;
    if (job.pullRequest !== null) return; // already through the gate
    if (job.humanGateApproved) return; // gate was already approved, pipeline is resuming
    job.requestApproval();
  }
}
