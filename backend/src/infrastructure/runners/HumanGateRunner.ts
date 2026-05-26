import type { Job } from '../../model/job/Job.js';
import type { PipelineNode } from '../../model/pipeline/PipelineNode.js';
import type { NodeRunner } from '../../model/runner/NodeRunner.js';

export class HumanGateRunner implements NodeRunner {
  readonly nodeType = 'humanGate' as const;

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (!job.config.humanGateAfterPlan) return;
    if (job.plan === null) return;
    if (job.pullRequest !== null) return;
    if (job.humanGateApproved) return;
    job.requestApproval();
  }
}
