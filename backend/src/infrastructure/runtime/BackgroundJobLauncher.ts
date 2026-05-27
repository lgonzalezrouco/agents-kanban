import type { JobLauncher } from '@/model/JobLauncher.js';
import type { JobId } from '@/model/job/JobId.js';
import type { RunJobUseCase } from '@/model/job/services/RunJobUseCase.js';
import type { Logger } from '@/infrastructure/logging/Logger.js';

export class BackgroundJobLauncher implements JobLauncher {
  private readonly inFlight = new Set<Promise<void>>();

  constructor(
    private readonly runJob: RunJobUseCase,
    private readonly logger?: Logger,
  ) {}

  launch(jobId: JobId): void {
    const promise = (async () => {
      try {
        await this.runJob.execute({ jobId });
      } catch (cause: unknown) {
        this.logger?.error(
          { jobId: jobId.toString(), cause },
          'Background pipeline execution crashed',
        );
      }
    })();
    this.inFlight.add(promise);
    void promise.finally(() => this.inFlight.delete(promise));
  }

  async awaitAll(): Promise<void> {
    while (this.inFlight.size > 0) {
      await Promise.allSettled([...this.inFlight]);
    }
  }
}
