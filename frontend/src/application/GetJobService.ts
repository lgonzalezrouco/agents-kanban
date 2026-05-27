import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { JobResponseDto } from '@/model/job/JobDtos.js';
import type { JobId } from '@/model/job/JobId.js';

export class GetJobService {
  private readonly jobsApi: JobsApiPort;

  constructor(jobsApi: JobsApiPort) {
    this.jobsApi = jobsApi;
  }

  execute(id: JobId): Promise<JobResponseDto> {
    return this.jobsApi.getJob(id);
  }
}
