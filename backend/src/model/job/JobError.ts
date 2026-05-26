export type JobErrorCode =
  | 'PlanFailed'
  | 'ImplementFailed'
  | 'ReviewerFailed'
  | 'Cancelled'
  | 'Timeout'
  | 'Unknown';

export interface JobError {
  readonly message: string;
  readonly code: JobErrorCode;
  readonly cause?: unknown;
}
