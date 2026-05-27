import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { CreateJobRequestDto, JobResponseDto, JobSummaryDto } from '@/model/job/JobDtos.js';
import type { JobId } from '@/model/job/JobId.js';
import { ApiError, readJson } from './apiError.js';

function apiKeyHeader(apiKey: string): HeadersInit {
  return { 'X-Api-Key': apiKey };
}

function headers(apiKey: string): HeadersInit {
  return { ...apiKeyHeader(apiKey), 'Content-Type': 'application/json' };
}

export function createJobsApiClient(baseUrl: string, apiKey: string): JobsApiPort {
  const base = baseUrl.replace(/\/$/, '');

  return {
    async listJobs(): Promise<JobSummaryDto[]> {
      const res = await fetch(`${base}/jobs`, { headers: apiKeyHeader(apiKey) });
      return readJson<JobSummaryDto[]>(res);
    },
    async getJob(id: JobId): Promise<JobResponseDto> {
      const res = await fetch(`${base}/jobs/${id}`, { headers: headers(apiKey) });
      return readJson<JobResponseDto>(res);
    },
    async createJob(body: CreateJobRequestDto): Promise<JobResponseDto> {
      const res = await fetch(`${base}/jobs`, {
        method: 'POST',
        headers: headers(apiKey),
        body: JSON.stringify(body),
      });
      return readJson<JobResponseDto>(res);
    },
    async approveJob(id: JobId): Promise<void> {
      const res = await fetch(`${base}/jobs/${id}/approve`, {
        method: 'POST',
        headers: headers(apiKey),
      });
      if (!res.ok) {
        throw new ApiError(res.status, `Request failed: ${res.status} ${res.statusText}`);
      }
    },
    async cancelJob(id: JobId): Promise<JobResponseDto> {
      const res = await fetch(`${base}/jobs/${id}/cancel`, {
        method: 'POST',
        headers: headers(apiKey),
      });
      return readJson<JobResponseDto>(res);
    },
  };
}
