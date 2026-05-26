import type { Job } from '../../model/job/Job.js';
import type { JobId } from '../../model/job/JobId.js';
import type { JobRepository } from '../../model/job/JobRepository.js';

export class InMemoryJobRepository implements JobRepository {
  private readonly jobs = new Map<string, Job>();

  async findById(id: JobId): Promise<Job | null> {
    return this.jobs.get(id.value) ?? null;
  }

  async findAll(): Promise<Job[]> {
    return Array.from(this.jobs.values());
  }

  async save(job: Job): Promise<void> {
    this.jobs.set(job.id.value, job);
  }
}
