import type { JobLauncher } from '@/model/JobLauncher.js';
import type { JobId } from '@/model/job/JobId.js';

export class FakeJobLauncher implements JobLauncher {
  readonly launched: string[] = [];

  launch(jobId: JobId): void {
    this.launched.push(jobId.toString());
  }

  async awaitAll(): Promise<void> {
    // no-op
  }
}
