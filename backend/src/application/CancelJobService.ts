import { JobStatus } from '../model/job/JobStatus.js';
import type { JobRepository } from '../model/job/JobRepository.js';
import type { EventPublisher } from '../model/shared/EventPublisher.js';
import type { JobId } from '../model/job/JobId.js';
import { err, ok } from '../shared/Result.js';
import type { Result } from '../shared/Result.js';
import { saveAndPublishJobEvents } from './saveAndPublishJobEvents.js';

export class CancelJobService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute(jobId: JobId): Promise<Result<void, 'not_found' | 'terminal'>> {
    const job = await this.jobs.findById(jobId);
    if (!job) return err('not_found');
    if (job.status.equals(JobStatus.Done) || job.status.equals(JobStatus.Failed)) {
      return err('terminal');
    }

    job.cancel();
    await saveAndPublishJobEvents(this.jobs, this.publisher, job);
    return ok(undefined);
  }
}
