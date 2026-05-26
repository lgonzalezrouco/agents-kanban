import type { Job } from './Job.js';
import type { JobId } from './JobId.js';

export interface JobRepository {
  findById(id: JobId): Promise<Job | null>;
  findAll(): Promise<Job[]>;
  save(job: Job): Promise<void>;
}
