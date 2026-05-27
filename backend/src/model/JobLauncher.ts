import type { JobId } from '@/model/job/JobId.js';

export interface JobLauncher {
  launch(jobId: JobId): void;
  awaitAll(): Promise<void>;
}
