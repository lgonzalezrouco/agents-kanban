import type { JobId } from '@/model/job/JobId.js';

export interface JobLauncher {
  launch(jobId: JobId): void;
  cancel(jobId: JobId): void;
  awaitAll(): Promise<void>;
}
