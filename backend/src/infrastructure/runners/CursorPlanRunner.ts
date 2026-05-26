import type { Job } from '../../model/job/Job.js';
import type { PipelineNode } from '../../model/pipeline/PipelineNode.js';
import type { Plan } from '../../model/plan/Plan.js';
import type { PlanRunner } from '../../model/runner/PlanRunner.js';
import { RunnerError } from '../../model/runner/RunnerError.js';

type ProducePlan = (task: string, repository: Job['repository']) => Promise<Plan>;

export class CursorPlanRunner implements PlanRunner {
  readonly nodeType = 'plan' as const;

  constructor(private readonly producePlan: ProducePlan) {}

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.plan !== null) return;
    try {
      const plan = await this.producePlan(job.task, job.repository);
      job.recordPlan(plan);
    } catch (cause: unknown) {
      const message = cause instanceof Error ? cause.message : 'Plan execution failed';
      throw new RunnerError(message, 'PlanFailed');
    }
  }
}
