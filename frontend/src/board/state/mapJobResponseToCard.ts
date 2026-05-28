import { jobId } from '@/model/job/JobId.js';
import { parseJobStatus } from '@/model/job/JobStatus.js';
import type { JobCardState, JobStage } from '@/model/job/JobCardState.js';
import type { JobResponseDto, JobSummaryDto } from '@/model/job/JobDtos.js';

const LOG_TAIL_MAX = 200;

function stageFromStatus(status: string): JobStage {
  if (status === 'Reviewing') return 'Review';
  if (status === 'WaitingApproval') return 'Plan';
  return 'Implement';
}

export function cardFromSummary(summary: JobSummaryDto): JobCardState {
  const status = parseJobStatus(summary.status);
  return {
    id: jobId(summary.id),
    task: summary.task,
    repository: summary.repository,
    status,
    stage: stageFromStatus(summary.status),
    logTail: [],
    plan: null,
    pullRequest: null,
    review: null,
    error: null,
    reviewFailedBanner: null,
    streamConnected: false,
    actionError: null,
  };
}

export function cardFromDetail(
  detail: JobResponseDto,
  previous: JobCardState | undefined,
): JobCardState {
  const status = parseJobStatus(detail.status);
  return {
    id: jobId(detail.id),
    task: detail.task,
    repository: detail.repository,
    status,
    stage: previous?.stage ?? stageFromStatus(detail.status),
    logTail: previous?.logTail ?? [],
    plan: detail.plan,
    pullRequest: detail.pullRequest,
    review: detail.review,
    error: detail.error,
    reviewFailedBanner: previous?.reviewFailedBanner ?? null,
    streamConnected: previous?.streamConnected ?? false,
    actionError: previous?.actionError ?? null,
  };
}

export function appendLogLine(tail: string[], line: string): string[] {
  const next = [...tail, line];
  if (next.length <= LOG_TAIL_MAX) return next;
  return next.slice(next.length - LOG_TAIL_MAX);
}
