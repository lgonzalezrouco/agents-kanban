import type { JobLauncher } from '@/model/JobLauncher.js';
import type { JobId } from '@/model/job/JobId.js';
import type { RunJobUseCase } from '@/model/job/services/RunJobUseCase.js';
import type { Logger } from '@/infrastructure/logging/Logger.js';

export type JobCancelHook = (jobId: JobId) => void;

export class BackgroundJobLauncher implements JobLauncher {
  private readonly inFlight = new Set<Promise<void>>();
  private readonly controllers = new Map<string, AbortController>();

  constructor(
    private readonly runJob: RunJobUseCase,
    private readonly logger?: Logger,
    private readonly onCancel?: JobCancelHook,
  ) {}

  launch(jobId: JobId): void {
    const key = jobId.toString();
    const controller = new AbortController();
    this.controllers.set(key, controller);
    const promise = (async () => {
      try {
        await this.runJob.execute({ jobId, signal: controller.signal });
      } catch (cause: unknown) {
        this.logger?.error({ jobId: key, cause }, 'Background pipeline execution crashed');
      }
    })();
    this.inFlight.add(promise);
    void promise.finally(() => {
      this.inFlight.delete(promise);
      if (this.controllers.get(key) === controller) this.controllers.delete(key);
    });
  }

  cancel(jobId: JobId): void {
    this.controllers.get(jobId.toString())?.abort();
    this.onCancel?.(jobId);
  }

  async awaitAll(): Promise<void> {
    while (this.inFlight.size > 0) {
      await Promise.allSettled([...this.inFlight]);
    }
  }
}
