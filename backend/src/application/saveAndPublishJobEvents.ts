import type { Job } from '../model/job/Job.js';
import type { JobRepository } from '../model/job/JobRepository.js';
import type { EventPublisher } from '../model/shared/EventPublisher.js';

export async function saveAndPublishJobEvents(
  jobs: JobRepository,
  publisher: EventPublisher,
  job: Job,
): Promise<void> {
  const events = job.peekEvents();
  await jobs.save(job);
  await publisher.dispatch(events);
  job.clearEvents();
}
