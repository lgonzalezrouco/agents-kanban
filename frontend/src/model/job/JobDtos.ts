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
  pipeline: {
    nodes: { id: string; type: string }[];
    edges: [string, string][];
  };
  config: {
    humanGateAfterPlan: boolean;
    reviewer: { model: string } | null;
  };
  humanGateApproved: boolean;
  plan: PlanDto | null;
  pullRequest: PullRequestDto | null;
  review: ReviewDto | null;
  error: JobErrorDto | null;
};

export type CreateJobRequestDto = {
  task: string;
  repository: string;
  options: {
    humanGate: boolean;
    reviewer: { model: 'opus-4.7' | 'sonnet-4.6' | 'haiku-4.5' } | null;
  };
};

export type ReviewerModel = NonNullable<CreateJobRequestDto['options']['reviewer']>['model'];
