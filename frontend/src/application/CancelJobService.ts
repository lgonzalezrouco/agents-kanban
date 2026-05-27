import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { JobId } from '@/model/job/JobId.js';
import type { JobResponseDto } from '@/model/job/JobDtos.js';

export class CancelJobService {
  private readonly jobsApi: JobsApiPort;

  constructor(jobsApi: JobsApiPort) {
    this.jobsApi = jobsApi;
  }

  execute(id: JobId): Promise<JobResponseDto> {
    return this.jobsApi.cancelJob(id);
  }
}
