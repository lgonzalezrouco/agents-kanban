import type { JobId } from './JobId.js';
import type { JobStatus } from './JobStatus.js';
import type { JobErrorDto, PlanDto, PullRequestDto, ReviewDto } from './JobDtos.js';

export type JobStage = 'Plan' | 'Implement' | 'Review';

export type JobCardState = {
  id: JobId;
  task: string;
  repository: string;
  status: JobStatus;
  stage: JobStage;
  logTail: string[];
  plan: PlanDto | null;
  pullRequest: PullRequestDto | null;
  review: ReviewDto | null;
  error: JobErrorDto | null;
  reviewFailedBanner: string | null;
  streamConnected: boolean;
  actionError: string | null;
};
