import type { Job } from '../../model/job/Job.js';
import type { PipelineNode } from '../../model/pipeline/PipelineNode.js';
import type { PullRequest } from '../../model/source/PullRequest.js';
import type { ImplementRunner } from '../../model/runner/ImplementRunner.js';
import { RunnerError } from '../../model/runner/RunnerError.js';
import { DomainError } from '../../shared/errors.js';

type ImplementPlan = (
  plan: NonNullable<Job['plan']>,
  repository: Job['repository'],
) => Promise<PullRequest>;

export class CursorImplementRunner implements ImplementRunner {
  readonly nodeType = 'implement' as const;

  constructor(private readonly implementPlan: ImplementPlan) {}

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.pullRequest !== null) return;
    if (job.plan === null) throw new DomainError('Cannot implement: plan is missing');
    try {
      const pr = await this.implementPlan(job.plan, job.repository);
      job.recordPullRequest(pr);
    } catch (cause: unknown) {
      const message = cause instanceof Error ? cause.message : 'Implement execution failed';
      throw new RunnerError(message, 'ImplementFailed');
    }
  }
}
