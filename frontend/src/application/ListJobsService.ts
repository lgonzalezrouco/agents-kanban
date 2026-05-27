import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { JobSummaryDto } from '@/model/job/JobDtos.js';

export class ListJobsService {
  private readonly jobsApi: JobsApiPort;

  constructor(jobsApi: JobsApiPort) {
    this.jobsApi = jobsApi;
  }

  execute(): Promise<JobSummaryDto[]> {
    return this.jobsApi.listJobs();
  }
}
