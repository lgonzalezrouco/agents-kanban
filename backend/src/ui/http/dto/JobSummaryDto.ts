import type { Job } from '@/model/job/Job.js';

export interface JobSummaryDto {
  id: string;
  task: string;
  repository: string;
  status: string;
}

export function toJobSummaryDto(job: Job): JobSummaryDto {
  return {
    id: job.id.toString(),
    task: job.task,
    repository: job.repository.toString(),
    status: job.status.toString(),
  };
}
