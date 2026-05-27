import type { ListJobsUseCase } from '@/model/job/services/ListJobsUseCase.js';
import type { JobRepository } from '@/model/job/JobRepository.js';
import type { Job } from '@/model/job/Job.js';

export class ListJobsUseCaseImpl implements ListJobsUseCase {
  constructor(private readonly jobs: JobRepository) {}

  async execute(): Promise<Job[]> {
    return this.jobs.findAll();
  }
}
