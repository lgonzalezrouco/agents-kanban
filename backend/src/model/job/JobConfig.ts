import type { ReviewerConfig } from './ReviewerConfig.js';

export interface JobConfig {
  readonly humanGateAfterPlan: boolean;
  readonly reviewer: ReviewerConfig | null;
}

export const DEFAULT_JOB_CONFIG: JobConfig = {
  humanGateAfterPlan: true,
  reviewer: null,
};
