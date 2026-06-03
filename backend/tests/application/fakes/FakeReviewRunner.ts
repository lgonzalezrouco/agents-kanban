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

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (!job.pipeline.hasNodeType('review')) return;
    if (job.review !== null) return;
    if (job.pullRequest === null) return;
    job.startReview();
    if (this._shouldThrow) {
      job.recordReviewFailure({
        message: 'FakeReviewRunner: forced failure',
        code: 'ReviewerFailed',
      });
      return;
    }
    if (!this._review) throw new Error('FakeReviewRunner: no review set');
    job.recordReview(this._review);
  }
}
