import type { JobLauncher } from '@/model/JobLauncher.js';
import type { JobId } from '@/model/job/JobId.js';

export class FakeJobLauncher implements JobLauncher {
  readonly launched: string[] = [];
  readonly cancelled: string[] = [];

  launch(jobId: JobId): void {
    this.launched.push(jobId.toString());
  }

  cancel(jobId: JobId): void {
    this.cancelled.push(jobId.toString());
  }

  async awaitAll(): Promise<void> {
    // no-op
  }
}
