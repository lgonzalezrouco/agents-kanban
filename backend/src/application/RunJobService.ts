import { JobStatus } from '../model/job/JobStatus.js';
import type { JobErrorCode } from '../model/job/JobError.js';
import type { JobRepository } from '../model/job/JobRepository.js';
import type { PipelineRunner } from '../model/runner/PipelineRunner.js';
import type { EventPublisher } from '../model/shared/EventPublisher.js';
import type { JobId } from '../model/job/JobId.js';
import { RunnerError } from '../model/runner/RunnerError.js';
import { DomainError } from '../shared/errors.js';
import { err, ok } from '../shared/Result.js';
import type { Result } from '../shared/Result.js';
import { saveAndPublishJobEvents } from './saveAndPublishJobEvents.js';

function extractErrorCode(cause: unknown): JobErrorCode {
  if (cause instanceof RunnerError) return cause.jobErrorCode;
  return 'Unknown';
}

export class RunJobService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly runner: PipelineRunner,
    private readonly publisher: EventPublisher,
  ) {}

  async execute(jobId: JobId): Promise<Result<void, 'not_found' | 'terminal'>> {
    const job = await this.jobs.findById(jobId);
    if (!job) return err('not_found');
    if (job.status.equals(JobStatus.Done) || job.status.equals(JobStatus.Failed)) {
      if (job.peekEvents().length > 0) {
        await saveAndPublishJobEvents(this.jobs, this.publisher, job);
      }
      return err('terminal');
    }

    if (job.status.equals(JobStatus.Pending)) {
      job.start();
    }

    let publicationFailed = false;
    let publicationCause: unknown;
    try {
      await this.runner.run(job, async (updatedJob) => {
        try {
          await saveAndPublishJobEvents(this.jobs, this.publisher, updatedJob);
        } catch (cause: unknown) {
          publicationFailed = true;
          publicationCause = cause;
          throw cause;
        }
      });
    } catch (cause: unknown) {
      if (publicationFailed && cause === publicationCause) throw cause;
      if (!(cause instanceof RunnerError) && !(cause instanceof DomainError)) {
        throw cause;
      }
      job.fail({
        message: cause instanceof Error ? cause.message : 'Pipeline execution failed',
        code: extractErrorCode(cause),
      });
    }

    // Running: pipeline completed without a review step.
    // Reviewing: ReviewRunner ran (success or non-fatal failure) and PipelineRunner exited early.
    // Both are valid "pipeline done" states that map to Done.
    if (job.status.equals(JobStatus.Running) || job.status.equals(JobStatus.Reviewing)) {
      job.finish();
    }

    await saveAndPublishJobEvents(this.jobs, this.publisher, job);
    return ok(undefined);
  }
}
