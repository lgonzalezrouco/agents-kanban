import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { PlanRunner } from '@/model/runner/PlanRunner.js';
import { RunnerError } from '@/model/runner/RunnerError.js';
import type { PlanService } from '@/model/plan/PlanService.js';

export class CursorPlanRunner implements PlanRunner {
  readonly nodeType = 'plan' as const;

  constructor(private readonly planService: PlanService) {}

  async run(job: Job, _node: PipelineNode, signal?: AbortSignal): Promise<void> {
    if (job.plan !== null) return;
    try {
      const plan = await this.planService.producePlan(job, signal);
      job.recordPlan(plan);
    } catch (cause: unknown) {
      const message = cause instanceof Error ? cause.message : 'Plan execution failed';
      throw new RunnerError(message, 'PlanFailed');
    }
  }
}
