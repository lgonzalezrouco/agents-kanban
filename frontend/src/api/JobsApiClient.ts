import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { CreateJobRequestDto, JobResponseDto, JobSummaryDto } from '@/model/job/JobDtos.js';
import type { JobId } from '@/model/job/JobId.js';
import { readJson } from './apiError.js';

const JSON_HEADERS: HeadersInit = { 'Content-Type': 'application/json' };

const FETCH_INIT: RequestInit = { credentials: 'include' };

export function createJobsApiClient(baseUrl: string): JobsApiPort {
  const base = baseUrl.replace(/\/$/, '');

  return {
    async listJobs(): Promise<JobSummaryDto[]> {
      const res = await fetch(`${base}/jobs`, FETCH_INIT);
      return readJson<JobSummaryDto[]>(res);
    },
    async getJob(id: JobId): Promise<JobResponseDto> {
      const res = await fetch(`${base}/jobs/${id}`, { ...FETCH_INIT, headers: JSON_HEADERS });
      return readJson<JobResponseDto>(res);
    },
    async createJob(body: CreateJobRequestDto): Promise<JobResponseDto> {
      const res = await fetch(`${base}/jobs`, {
        ...FETCH_INIT,
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(body),
      });
      return readJson<JobResponseDto>(res);
    },
    async approveJob(id: JobId): Promise<JobResponseDto> {
      const res = await fetch(`${base}/jobs/${id}/approve`, {
        ...FETCH_INIT,
        method: 'POST',
        headers: JSON_HEADERS,
      });
      return readJson<JobResponseDto>(res);
    },
    async cancelJob(id: JobId): Promise<JobResponseDto> {
      const res = await fetch(`${base}/jobs/${id}/cancel`, {
        ...FETCH_INIT,
        method: 'POST',
        headers: JSON_HEADERS,
      });
      return readJson<JobResponseDto>(res);
    },
  };
}
