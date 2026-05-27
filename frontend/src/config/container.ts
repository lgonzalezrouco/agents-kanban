import { GetStatusService } from '../application/GetStatusService.js';
import { ListJobsService } from '../application/ListJobsService.js';
import { GetJobService } from '../application/GetJobService.js';
import { CreateJobService } from '../application/CreateJobService.js';
import { ApproveJobService } from '../application/ApproveJobService.js';
import { CancelJobService } from '../application/CancelJobService.js';
import { ListRepositoriesService } from '../application/ListRepositoriesService.js';
import { SubscribeToJobService } from '../application/SubscribeToJobService.js';
import { createStatusFetcher } from '../infrastructure/api/StatusApiClient.js';
import { createJobsApiClient } from '../infrastructure/api/JobsApiClient.js';
import { createRepositoriesApiClient } from '../infrastructure/api/RepositoriesApiClient.js';
import { createSseJobEventStream } from '../infrastructure/stream/SseJobEventStream.js';
import { createJobsStore } from '../ui/state/jobsStore.js';
import { JobStreamRegistry } from '../ui/state/JobStreamRegistry.js';

function normalizeApiUrl(url: string): string {
  const trimmed = url.trim().replace(/\/$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const apiUrl = normalizeApiUrl(import.meta.env.VITE_API_URL ?? '');
const apiKey = import.meta.env.VITE_DASHBOARD_SECRET ?? '';

if (!apiKey) {
  throw new Error('VITE_DASHBOARD_SECRET must be set');
}
if (!apiUrl) {
  throw new Error('VITE_API_URL must be set');
}

const jobsApi = createJobsApiClient(apiUrl, apiKey);
const repositoriesApi = createRepositoriesApiClient(apiUrl, apiKey);
const sseStream = createSseJobEventStream(apiUrl, apiKey);

export const jobsStore = createJobsStore();
export const jobStreamRegistry = new JobStreamRegistry(jobsStore, sseStream);

export const listJobsService = new ListJobsService(jobsApi);
export const getJobService = new GetJobService(jobsApi);
export const createJobService = new CreateJobService(jobsApi);
export const approveJobService = new ApproveJobService(jobsApi);
export const cancelJobService = new CancelJobService(jobsApi);
export const listRepositoriesService = new ListRepositoriesService(repositoriesApi);
export const subscribeToJobService = new SubscribeToJobService(sseStream);

export const getStatusService = new GetStatusService(createStatusFetcher(apiUrl, apiKey));
