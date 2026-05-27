import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { Plan } from '@/model/plan/Plan.js';
import type { PlanRunner } from '@/model/runner/PlanRunner.js';
import { RunnerError } from '@/model/runner/RunnerError.js';

export class FakePlanRunner implements PlanRunner {
  readonly nodeType = 'plan' as const;
  private _shouldThrow = false;
  private _plan: Plan | null = null;

  setResult(plan: Plan): void {
    this._plan = plan;
  }

  setShouldThrow(value: boolean): void {
    this._shouldThrow = value;
  }

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.plan !== null) return;
    if (this._shouldThrow) throw new RunnerError('FakePlanRunner: forced failure', 'PlanFailed');
    if (!this._plan) throw new Error('FakePlanRunner: no plan set');
    job.recordPlan(this._plan);
  }
}
