import { createJobsApiClient } from '../api/JobsApiClient.js';
import { createRepositoriesApiClient } from '../api/RepositoriesApiClient.js';
import { createSseJobEventStream } from '../api/stream/SseJobEventStream.js';
import { createJobsStore } from '../board/state/jobsStore.js';
import { JobStreamRegistry } from '../board/state/JobStreamRegistry.js';

function normalizeApiUrl(url: string): string {
  const trimmed = url.trim().replace(/\/$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const apiUrl = normalizeApiUrl(import.meta.env.VITE_API_URL ?? '');

if (!apiUrl) {
  throw new Error('VITE_API_URL must be set');
}

export const jobsApi = createJobsApiClient(apiUrl);
export const repositoriesApi = createRepositoriesApiClient(apiUrl);
export const jobEventStream = createSseJobEventStream(apiUrl);

export const jobsStore = createJobsStore();

export const jobStreamRegistry = new JobStreamRegistry(jobsStore, jobEventStream, jobsApi);
