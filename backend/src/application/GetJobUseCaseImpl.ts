import type { GetJobUseCase, GetJobCommand } from '@/model/job/services/GetJobUseCase.js';
import type { JobRepository } from '@/model/job/JobRepository.js';
import type { Job } from '@/model/job/Job.js';

export class GetJobUseCaseImpl implements GetJobUseCase {
  constructor(private readonly jobs: JobRepository) {}

  async execute(command: GetJobCommand): Promise<Job | null> {
    return this.jobs.findById(command.jobId);
  }
}
