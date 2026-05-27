import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { ImplementRunner } from '@/model/runner/ImplementRunner.js';
import { RunnerError } from '@/model/runner/RunnerError.js';
import { DomainError } from '@/model/error/DomainError.js';
import type { ImplementService } from '@/model/implement/ImplementService.js';

export class CursorImplementRunner implements ImplementRunner {
  readonly nodeType = 'implement' as const;

  constructor(private readonly implementService: ImplementService) {}

  async run(job: Job, _node: PipelineNode, signal?: AbortSignal): Promise<void> {
    if (job.pullRequest !== null) return;
    if (job.plan === null) throw new DomainError('Cannot implement: plan is missing');
    try {
      const pullRequest = await this.implementService.implementPlan(job, signal);
      job.recordPullRequest(pullRequest);
    } catch (cause: unknown) {
      const message = cause instanceof Error ? cause.message : 'Implement execution failed';
      throw new RunnerError(message, 'ImplementFailed');
    }
  }
}
