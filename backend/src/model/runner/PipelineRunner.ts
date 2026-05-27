import type { Job } from '@/model/job/Job.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';
import type { NodeType } from '@/model/pipeline/NodeType.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { DomainError } from '@/model/error/DomainError.js';

type NodeCompletedHandler = (job: Job) => Promise<void>;

export class PipelineRunner {
  constructor(private readonly runners: ReadonlyMap<NodeType, NodeRunner>) {}

  async run(job: Job, onNodeCompleted?: NodeCompletedHandler, signal?: AbortSignal): Promise<void> {
    for (const node of job.pipeline.executionPlan().order()) {
      if (signal?.aborted) break;
      // Exit early if job entered a terminal or paused state
      if (
        job.status.equals(JobStatus.WaitingApproval) ||
        job.status.equals(JobStatus.Reviewing) ||
        job.status.equals(JobStatus.Done) ||
        job.status.equals(JobStatus.Failed)
      ) {
        break;
      }
      const runner = this.runners.get(node.type);
      if (!runner) {
        throw new DomainError(`No runner registered for node type: "${node.type}"`);
      }
      await runner.run(job, node, signal);
      if (signal?.aborted) break;
      if (onNodeCompleted) await onNodeCompleted(job);
    }
  }
}
