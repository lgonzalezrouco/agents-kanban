import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { Pipeline } from '@/model/pipeline/Pipeline.js';
import type { JobConfig } from '@/model/job/JobConfig.js';
import type { Job } from '@/model/job/Job.js';

export interface CreateJobCommand {
  readonly task: string;
  readonly repository: RepositoryUrl;
  readonly pipeline: Pipeline;
  readonly config?: JobConfig;
}

export interface CreateJobUseCase {
  execute(command: CreateJobCommand): Promise<Job>;
}
