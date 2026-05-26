import type { Job } from '../model/job/Job.js';
import type { JobRepository } from '../model/job/JobRepository.js';

export class ListJobsService {
  constructor(private readonly jobs: JobRepository) {}

  async execute(): Promise<Job[]> {
    return this.jobs.findAll();
  }
}
