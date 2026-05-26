import type { Job } from '../../model/job/Job.js';
import type { PipelineNode } from '../../model/pipeline/PipelineNode.js';
import type { Review } from '../../model/review/Review.js';
import type { ReviewRunner } from '../../model/runner/ReviewRunner.js';

type ReviewPullRequest = (
  pullRequest: NonNullable<Job['pullRequest']>,
  repository: Job['repository'],
  reviewer: NonNullable<Job['config']['reviewer']>,
) => Promise<Review>;

export class AnthropicReviewRunner implements ReviewRunner {
  readonly nodeType = 'review' as const;

  constructor(private readonly reviewPullRequest: ReviewPullRequest) {}

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.config.reviewer === null) return;
    if (job.review !== null) return;
    if (job.pullRequest === null) return;
    job.startReview();
    try {
      const review = await this.reviewPullRequest(
        job.pullRequest,
        job.repository,
        job.config.reviewer,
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
