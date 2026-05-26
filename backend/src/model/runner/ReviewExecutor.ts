import type { PullRequest } from '../source/PullRequest.js';
import type { Review } from '../review/Review.js';
import type { RepositoryUrl } from '../source/RepositoryUrl.js';
import type { ReviewerConfig } from '../job/ReviewerConfig.js';

export interface ReviewExecutor {
  review(pr: PullRequest, repo: RepositoryUrl, reviewer: ReviewerConfig): Promise<Review>;
}
