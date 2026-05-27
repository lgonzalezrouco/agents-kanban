import { Job } from '@/model/job/Job.js';
import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { Pipeline } from '@/model/pipeline/Pipeline.js';
import type { JobConfig } from '@/model/job/JobConfig.js';
import type { JobEventDispatcher } from '@/application/JobEventDispatcher.js';

export class CreateJobService {
  constructor(private readonly dispatcher: JobEventDispatcher) {}

  async execute(input: {
    task: string;
    repository: RepositoryUrl;
    pipeline: Pipeline;
    config?: JobConfig;
  }): Promise<Job> {
    const job = Job.create(input.task, input.repository, input.pipeline, input.config);
    await this.dispatcher.dispatch(job);
    return job;
  }
}
