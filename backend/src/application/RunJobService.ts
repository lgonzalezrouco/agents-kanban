import { JobStatus } from '../model/job/JobStatus.js';
import type { JobErrorCode } from '../model/job/JobError.js';
import type { JobRepository } from '../model/job/JobRepository.js';
import type { PipelineRunner } from '../model/runner/PipelineRunner.js';
import type { EventPublisher } from '../model/shared/EventPublisher.js';
import type { JobId } from '../model/job/JobId.js';
import { RunnerError } from '../model/runner/RunnerError.js';
import { err, ok } from '../shared/Result.js';
import type { Result } from '../shared/Result.js';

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
      return err('terminal');
    }

    if (job.status.equals(JobStatus.Pending)) {
      job.start();
    }

    try {
      await this.runner.run(job);
    } catch (cause: unknown) {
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

    await this.jobs.save(job);
    await this.publisher.dispatch(job.pullEvents());
    return ok(undefined);
  }
}
