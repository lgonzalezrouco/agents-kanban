import { JobStatus } from '@/model/job/JobStatus.js';
import type { JobRepository } from '@/model/job/JobRepository.js';
import { err, ok } from '@/model/result/Result.js';
import type { Result } from '@/model/result/Result.js';
import type { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import type { CancelJobUseCase, CancelJobCommand } from '@/model/job/services/CancelJobUseCase.js';

export class CancelJobUseCaseImpl implements CancelJobUseCase {
  constructor(
    private readonly jobs: JobRepository,
    private readonly dispatcher: JobEventDispatcher,
  ) {}

  async execute(command: CancelJobCommand): Promise<Result<void, 'not_found' | 'terminal'>> {
    const job = await this.jobs.findById(command.jobId);
    if (!job) return err('not_found');
    if (job.status.equals(JobStatus.Done) || job.status.equals(JobStatus.Failed)) {
      return err('terminal');
    }

    job.cancel();
    await this.dispatcher.dispatch(job);
    return ok(undefined);
  }
}
