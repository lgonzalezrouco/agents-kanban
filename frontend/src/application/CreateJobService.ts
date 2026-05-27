import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { CreateJobRequestDto, JobResponseDto } from '@/model/job/JobDtos.js';

export class CreateJobService {
  private readonly jobsApi: JobsApiPort;

  constructor(jobsApi: JobsApiPort) {
    this.jobsApi = jobsApi;
  }

  execute(body: CreateJobRequestDto): Promise<JobResponseDto> {
    return this.jobsApi.createJob(body);
  }
}
