import type { Job } from '@/model/job/Job.js';
import type { JobId } from '@/model/job/JobId.js';
import type { JobRepository } from '@/model/job/JobRepository.js';

export class InMemoryJobRepository implements JobRepository {
  private readonly jobs = new Map<string, Job>();

  findById(id: JobId): Promise<Job | null> {
    return Promise.resolve(this.jobs.get(id.value) ?? null);
  }

  findAll(): Promise<Job[]> {
    return Promise.resolve(Array.from(this.jobs.values()));
  }

  save(job: Job): Promise<void> {
    this.jobs.set(job.id.value, job);
    return Promise.resolve();
  }
}
