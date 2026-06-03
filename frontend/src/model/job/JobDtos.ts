import type { PipelineDto, PipelineResponseDto } from '@/model/pipeline/pipelineDto.js';

export type JobSummaryDto = {
  id: string;
  task: string;
  repository: string;
  status: string;
};

export type PlanDto = { markdown: string; producedAt: string };
export type PullRequestDto = { number: number; url: string; branch: string };
export type ReviewDto = { markdown: string; model: string; completedAt: string };
export type JobErrorDto = { message: string; code: string };

export type JobResponseDto = {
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
};

export type CreateJobRequestDto = {
  task: string;
  repository: string;
  pipeline: PipelineDto;
};
