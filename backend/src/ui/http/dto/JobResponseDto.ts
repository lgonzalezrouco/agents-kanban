import type { Job } from '@/model/job/Job.js';

export interface PipelineNodeResponseDto {
  id: string;
  type: string;
  config?: Record<string, unknown>;
}

export interface PipelineResponseDto {
  nodes: PipelineNodeResponseDto[];
  edges: [string, string][];
}

export interface PlanDto {
  markdown: string;
  producedAt: string;
}

export interface PullRequestDto {
  number: number;
  url: string;
  branch: string;
}

export interface ReviewDto {
  markdown: string;
  model: string;
  completedAt: string;
}

export interface JobErrorDto {
  message: string;
  code: string;
}

export interface JobResponseDto {
  id: string;
  task: string;
  repository: string;
  status: string;
  pipeline: PipelineResponseDto;
  humanGateApproved: boolean;
  plan: PlanDto | null;
  pullRequest: PullRequestDto | null;
  review: ReviewDto | null;
  error: JobErrorDto | null;
}

export function toJobResponseDto(job: Job): JobResponseDto {
  return {
    id: job.id.toString(),
    task: job.task,
    repository: job.repository.toString(),
    status: job.status.toString(),
    pipeline: {
      nodes: job.pipeline.nodes.map((n) => {
        const base = { id: n.id, type: n.type };
        if (n.config !== undefined && Object.keys(n.config).length > 0) {
          return { ...base, config: { ...n.config } };
        }
        return base;
      }),
      edges: [...job.pipeline.edges],
    },
    humanGateApproved: job.humanGateApproved,
    plan:
      job.plan !== null
        ? { markdown: job.plan.markdown, producedAt: job.plan.producedAt.toISOString() }
        : null,
    pullRequest:
      job.pullRequest !== null
        ? {
            number: job.pullRequest.number,
            url: job.pullRequest.url,
            branch: job.pullRequest.branch.value,
          }
        : null,
    review:
      job.review !== null
        ? {
            markdown: job.review.markdown,
            model: job.review.model,
            completedAt: job.review.completedAt.toISOString(),
          }
        : null,
    error: job.error !== null ? { message: job.error.message, code: job.error.code } : null,
  };
}
