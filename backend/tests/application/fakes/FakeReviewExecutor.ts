import type { ReviewExecutor } from '../../../src/model/runner/ReviewExecutor.js';
import type { PullRequest } from '../../../src/model/source/PullRequest.js';
import type { Review } from '../../../src/model/review/Review.js';
import type { RepositoryUrl } from '../../../src/model/source/RepositoryUrl.js';
import type { ReviewerConfig } from '../../../src/model/job/ReviewerConfig.js';

export class FakeReviewExecutor implements ReviewExecutor {
  private _shouldThrow = false;
  private _review: Review | null = null;

  setResult(review: Review): void {
    this._review = review;
  }

  setShouldThrow(value: boolean): void {
    this._shouldThrow = value;
  }

  async review(_pr: PullRequest, _repo: RepositoryUrl, _reviewer: ReviewerConfig): Promise<Review> {
    if (this._shouldThrow) throw new Error('FakeReviewExecutor: forced failure');
    if (!this._review) throw new Error('FakeReviewExecutor: no review set');
    return this._review;
  }
}
