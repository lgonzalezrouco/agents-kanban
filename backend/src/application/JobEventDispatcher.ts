import type { Job } from '../model/job/Job.js';
import type { JobRepository } from '../model/job/JobRepository.js';
import type { EventPublisher } from '../model/shared/EventPublisher.js';

export class JobEventDispatcher {
  constructor(
    private readonly repository: JobRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async dispatch(job: Job): Promise<void> {
    const events = job.peekEvents();
    await this.repository.save(job);
    await this.publisher.dispatch(events);
    job.clearEvents();
  }
}
