import { JobStatus } from '@/model/job/JobStatus.js';
import type { JobRepository } from '@/model/job/JobRepository.js';
import type { JobId } from '@/model/job/JobId.js';
import { err, ok } from '@/model/result/Result.js';
import type { Result } from '@/model/result/Result.js';
import type { JobEventDispatcher } from '@/application/JobEventDispatcher.js';

export class CancelJobService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly dispatcher: JobEventDispatcher,
  ) {}

  async execute(jobId: JobId): Promise<Result<void, 'not_found' | 'terminal'>> {
    const job = await this.jobs.findById(jobId);
    if (!job) return err('not_found');
    if (job.status.equals(JobStatus.Done) || job.status.equals(JobStatus.Failed)) {
      return err('terminal');
    }

    job.cancel();
    await this.dispatcher.dispatch(job);
    return ok(undefined);
  }
}
