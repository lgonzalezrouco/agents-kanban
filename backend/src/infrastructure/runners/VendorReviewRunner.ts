import type { Job } from '@/model/job/Job.js';
import type { ReviewerConfig } from '@/model/job/ReviewerConfig.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { parseReviewNodeConfig } from '@/model/review/parseReviewNodeConfig.js';
import type { Review } from '@/model/review/Review.js';
import type { ReviewRunner } from '@/model/runner/ReviewRunner.js';

type ReviewPullRequest = (
  pullRequest: NonNullable<Job['pullRequest']>,
  repository: Job['repository'],
  reviewer: ReviewerConfig,
) => Promise<Review>;

export class VendorReviewRunner implements ReviewRunner {
  readonly nodeType = 'review' as const;

  constructor(private readonly reviewPullRequest: ReviewPullRequest) {}

  async run(job: Job, node: PipelineNode): Promise<void> {
    const configResult = parseReviewNodeConfig(node);
    if (!configResult.ok) return;
    if (job.review !== null) return;
    if (job.pullRequest === null) return;
    job.startReview();
    try {
      const review = await this.reviewPullRequest(
        job.pullRequest,
        job.repository,
        configResult.value,
      );
      job.recordReview(review);
    } catch (cause: unknown) {
      job.recordReviewFailure({
        message: cause instanceof Error ? cause.message : 'Review failed',
        code: 'ReviewerFailed',
        cause,
      });
    }
  }
}
