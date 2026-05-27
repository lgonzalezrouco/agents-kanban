import { JobStatus } from '@/model/job/JobStatus.js';
import type { Job } from '@/model/job/Job.js';
import type { JobErrorCode } from '@/model/job/JobError.js';
import type { JobRepository } from '@/model/job/JobRepository.js';
import type { PipelineRunner } from '@/model/runner/PipelineRunner.js';
import { RunnerError } from '@/model/runner/RunnerError.js';
import { DomainError } from '@/model/error/DomainError.js';
import { err, ok } from '@/model/result/Result.js';
import type { Result } from '@/model/result/Result.js';
import type { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import type { RunJobUseCase, RunJobCommand } from '@/model/job/services/RunJobUseCase.js';

export class RunJobUseCaseImpl implements RunJobUseCase {
  constructor(
    private readonly jobs: JobRepository,
    private readonly runner: PipelineRunner,
    private readonly dispatcher: JobEventDispatcher,
  ) {}

  async execute(command: RunJobCommand): Promise<Result<void, 'not_found' | 'terminal'>> {
    const job = await this.jobs.findById(command.jobId);
    if (!job) return err('not_found');
    if (this.isTerminal(job)) return this.flushTerminal(job);
    if (job.status.equals(JobStatus.Pending)) job.start();
    await this.runPipelineHandlingFailures(job);
    this.finalizeIfRunnable(job);
    await this.dispatcher.dispatch(job);
    return ok(undefined);
  }

  private isTerminal(job: Job): boolean {
    return job.status.equals(JobStatus.Done) || job.status.equals(JobStatus.Failed);
  }

  private async flushTerminal(job: Job): Promise<Result<void, 'terminal'>> {
    if (job.peekEvents().length > 0) {
      await this.dispatcher.dispatch(job);
    }
    return err('terminal');
  }

  private async runPipelineHandlingFailures(job: Job): Promise<void> {
    let publicationFailed = false;
    let publicationCause: unknown;
    try {
      await this.runner.run(job, async (updatedJob) => {
        try {
          await this.dispatcher.dispatch(updatedJob);
        } catch (cause: unknown) {
          publicationFailed = true;
          publicationCause = cause;
          throw cause;
        }
      });
    } catch (cause: unknown) {
      if (publicationFailed && cause === publicationCause) throw cause;
      if (!(cause instanceof RunnerError) && !(cause instanceof DomainError)) throw cause;
      job.fail({
        message: cause instanceof Error ? cause.message : 'Pipeline execution failed',
        code: RunJobUseCaseImpl.extractErrorCode(cause),
      });
    }
  }

  private finalizeIfRunnable(job: Job): void {
    // Running: pipeline completed without a review step.
    // Reviewing: ReviewRunner ran (success or non-fatal failure) and PipelineRunner exited early.
    // Both are valid "pipeline done" states that map to Done.
    if (job.status.equals(JobStatus.Running) || job.status.equals(JobStatus.Reviewing)) {
      job.finish();
    }
  }

  private static extractErrorCode(cause: unknown): JobErrorCode {
    if (cause instanceof RunnerError) return cause.jobErrorCode;
    return 'Unknown';
  }
}
