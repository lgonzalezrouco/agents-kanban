import type { NodeRunner } from '../NodeRunner.js';
import type { PlanExecutor } from '../PlanExecutor.js';
import type { Job } from '../../job/Job.js';
import type { PipelineNode } from '../../pipeline/PipelineNode.js';
import { RunnerError } from '../RunnerError.js';

export class PlanRunner implements NodeRunner {
  readonly nodeType = 'plan' as const;

  constructor(private readonly executor: PlanExecutor) {}

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.plan !== null) return; // already done
    try {
      const plan = await this.executor.producePlan(job.task, job.repository);
      job.recordPlan(plan);
    } catch (cause: unknown) {
      const message = cause instanceof Error ? cause.message : 'Plan execution failed';
      throw new RunnerError(message, 'PlanFailed');
    }
  }
}
