import { Job } from '../model/job/Job.js';
import type { JobRepository } from '../model/job/JobRepository.js';
import type { EventPublisher } from '../model/shared/EventPublisher.js';
import type { RepositoryUrl } from '../model/source/RepositoryUrl.js';
import type { Pipeline } from '../model/pipeline/Pipeline.js';
import type { JobConfig } from '../model/job/JobConfig.js';

export class CreateJobService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute(input: {
    task: string;
    repository: RepositoryUrl;
    pipeline: Pipeline;
    config?: JobConfig;
  }): Promise<Job> {
    const job = Job.create(input.task, input.repository, input.pipeline, input.config);
    await this.jobs.save(job);
    await this.publisher.dispatch(job.pullEvents());
    return job;
  }
}
