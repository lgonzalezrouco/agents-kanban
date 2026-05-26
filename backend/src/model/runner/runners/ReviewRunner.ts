import type { NodeRunner } from '../NodeRunner.js';
import type { ReviewExecutor } from '../ReviewExecutor.js';
import type { Job } from '../../job/Job.js';
import type { PipelineNode } from '../../pipeline/PipelineNode.js';

export class ReviewRunner implements NodeRunner {
  readonly nodeType = 'review' as const;

  constructor(private readonly executor: ReviewExecutor) {}

  async run(job: Job, _node: PipelineNode): Promise<void> {
    if (job.config.reviewer === null) return;
    if (job.review !== null) return; // already done
    if (job.pullRequest === null) return; // no PR to review
    job.startReview();
    try {
      const review = await this.executor.review(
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
