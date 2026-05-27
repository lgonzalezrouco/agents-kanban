export type JobStatus = 'Pending' | 'Running' | 'WaitingApproval' | 'Reviewing' | 'Done' | 'Failed';

export function parseJobStatus(raw: string): JobStatus {
  const values: JobStatus[] = [
    'Pending',
    'Running',
    'WaitingApproval',
    'Reviewing',
    'Done',
    'Failed',
  ];
  if ((values as string[]).includes(raw)) {
    return raw as JobStatus;
  }
  throw new Error(`Invalid job status: ${raw}`);
}
