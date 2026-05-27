import type { Job } from '@/model/job/Job.js';
import type { PullRequest } from '@/model/source/PullRequest.js';

export interface ImplementService {
  implementPlan(job: Job, signal?: AbortSignal): Promise<PullRequest>;
}
