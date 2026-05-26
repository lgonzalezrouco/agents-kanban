import type { Job } from '../model/job/Job.js';
import type { JobRepository } from '../model/job/JobRepository.js';
import type { JobId } from '../model/job/JobId.js';

export class GetJobService {
  constructor(private readonly jobs: JobRepository) {}

  async execute(jobId: JobId): Promise<Job | null> {
    return this.jobs.findById(jobId);
  }
}
