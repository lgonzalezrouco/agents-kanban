import type { ImplementExecutor } from '../../../src/model/runner/ImplementExecutor.js';
import type { Plan } from '../../../src/model/plan/Plan.js';
import type { PullRequest } from '../../../src/model/source/PullRequest.js';
import type { RepositoryUrl } from '../../../src/model/source/RepositoryUrl.js';

export class FakeImplementExecutor implements ImplementExecutor {
  private _shouldThrow = false;
  private _pullRequest: PullRequest | null = null;

  setResult(pullRequest: PullRequest): void {
    this._pullRequest = pullRequest;
  }

  setShouldThrow(value: boolean): void {
    this._shouldThrow = value;
  }

  async implementPlan(_plan: Plan, _repo: RepositoryUrl): Promise<PullRequest> {
    if (this._shouldThrow) throw new Error('FakeImplementExecutor: forced failure');
    if (!this._pullRequest) throw new Error('FakeImplementExecutor: no pull request set');
    return this._pullRequest;
  }
}
