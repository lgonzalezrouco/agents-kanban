import type { NodeRunner } from '../NodeRunner.js';
import type { ImplementExecutor } from '../ImplementExecutor.js';
import type { Job } from '../../job/Job.js';
import type { PipelineNode } from '../../pipeline/PipelineNode.js';
import { DomainError } from '../../../shared/errors.js';
import { RunnerError } from '../RunnerError.js';

export class ImplementRunner implements NodeRunner {
  readonly nodeType = 'implement' as const;

  constructor(private readonly executor: ImplementExecutor) {}

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.pullRequest !== null) return; // already done
    if (job.plan === null) throw new DomainError('Cannot implement: plan is missing');
    try {
      const pr = await this.executor.implementPlan(job.plan, job.repository);
      job.recordPullRequest(pr);
    } catch (cause: unknown) {
      const message = cause instanceof Error ? cause.message : 'Implement execution failed';
      throw new RunnerError(message, 'ImplementFailed');
    }
  }
}
