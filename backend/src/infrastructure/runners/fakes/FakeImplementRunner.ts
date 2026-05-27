import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { PullRequest } from '@/model/source/PullRequest.js';
import type { ImplementRunner } from '@/model/runner/ImplementRunner.js';
import { RunnerError } from '@/model/runner/RunnerError.js';
import { DomainError } from '@/model/error/DomainError.js';

export class FakeImplementRunner implements ImplementRunner {
  readonly nodeType = 'implement' as const;
  private _shouldThrow = false;
  private _pullRequest: PullRequest | null = null;

  setResult(pullRequest: PullRequest): void {
    this._pullRequest = pullRequest;
  }

  setShouldThrow(value: boolean): void {
    this._shouldThrow = value;
  }

  run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.pullRequest !== null) return Promise.resolve();
    if (job.plan === null)
      return Promise.reject(new DomainError('Cannot implement: plan is missing'));
    if (this._shouldThrow)
      return Promise.reject(
        new RunnerError('FakeImplementRunner: forced failure', 'ImplementFailed'),
      );
    if (!this._pullRequest)
      return Promise.reject(new Error('FakeImplementRunner: no pull request set'));
    job.recordPullRequest(this._pullRequest);
    return Promise.resolve();
  }
}
