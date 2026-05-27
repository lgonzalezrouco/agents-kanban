import type { Job } from '@/model/job/Job.js';

export interface ListJobsUseCase {
  execute(): Promise<Job[]>;
}
