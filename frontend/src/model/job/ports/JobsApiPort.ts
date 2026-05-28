import type { CreateJobRequestDto, JobResponseDto, JobSummaryDto } from '../JobDtos.js';
import type { JobId } from '../JobId.js';

export type JobsApiPort = {
  listJobs(): Promise<JobSummaryDto[]>;
  getJob(id: JobId): Promise<JobResponseDto>;
  createJob(body: CreateJobRequestDto): Promise<JobResponseDto>;
  approveJob(id: JobId): Promise<JobResponseDto>;
  cancelJob(id: JobId): Promise<JobResponseDto>;
};
