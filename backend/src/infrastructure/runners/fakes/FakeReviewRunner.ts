import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { Review } from '@/model/review/Review.js';
import type { ReviewRunner } from '@/model/runner/ReviewRunner.js';

export class FakeReviewRunner implements ReviewRunner {
  readonly nodeType = 'review' as const;
  private _shouldThrow = false;
  private _review: Review | null = null;

  setResult(review: Review): void {
    this._review = review;
  }

  setShouldThrow(value: boolean): void {
    this._shouldThrow = value;
  }

  run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.config.reviewer === null) return Promise.resolve();
    if (job.review !== null) return Promise.resolve();
    if (job.pullRequest === null) return Promise.resolve();
    job.startReview();
    if (this._shouldThrow) {
      job.recordReviewFailure({
        message: 'FakeReviewRunner: forced failure',
        code: 'ReviewerFailed',
      });
      return Promise.resolve();
    }
    if (!this._review) return Promise.reject(new Error('FakeReviewRunner: no review set'));
    job.recordReview(this._review);
    return Promise.resolve();
  }
}
