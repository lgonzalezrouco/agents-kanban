import type { Job } from '@/model/job/Job.js';
import type { JobId } from '@/model/job/JobId.js';

export interface JobRepository {
  findById(id: JobId): Promise<Job | null>;
  findAll(): Promise<Job[]>;
  save(job: Job): Promise<void>;
}
