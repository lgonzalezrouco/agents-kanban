import type { PlanExecutor } from '../../../src/model/runner/PlanExecutor.js';
import type { Plan } from '../../../src/model/plan/Plan.js';
import type { RepositoryUrl } from '../../../src/model/source/RepositoryUrl.js';

export class FakePlanExecutor implements PlanExecutor {
  private _shouldThrow = false;
  private _plan: Plan | null = null;

  setResult(plan: Plan): void {
    this._plan = plan;
  }

  setShouldThrow(value: boolean): void {
    this._shouldThrow = value;
  }

  async producePlan(_task: string, _repo: RepositoryUrl): Promise<Plan> {
    if (this._shouldThrow) throw new Error('FakePlanExecutor: forced failure');
    if (!this._plan) throw new Error('FakePlanExecutor: no plan set');
    return this._plan;
  }
}
