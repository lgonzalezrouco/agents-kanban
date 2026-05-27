import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { JobId } from '@/model/job/JobId.js';

export class ApproveJobService {
  private readonly jobsApi: JobsApiPort;

  constructor(jobsApi: JobsApiPort) {
    this.jobsApi = jobsApi;
  }

  execute(id: JobId): Promise<void> {
    return this.jobsApi.approveJob(id);
  }
}
