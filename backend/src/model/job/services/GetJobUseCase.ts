import type { JobId } from '@/model/job/JobId.js';
import type { Job } from '@/model/job/Job.js';

export interface GetJobCommand {
  readonly jobId: JobId;
}

export interface GetJobUseCase {
  execute(command: GetJobCommand): Promise<Job | null>;
}
