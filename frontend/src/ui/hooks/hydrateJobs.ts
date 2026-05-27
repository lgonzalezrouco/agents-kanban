import { ApiError } from '@/infrastructure/api/apiError.js';
import { jobId } from '@/model/job/JobId.js';
import { parseJobStatus } from '@/model/job/JobStatus.js';
import type { JobSummaryDto } from '@/model/job/JobDtos.js';
import type { GetJobService } from '@/application/GetJobService.js';
import type { ListJobsService } from '@/application/ListJobsService.js';
import type { JobStreamRegistry } from '@/ui/state/JobStreamRegistry.js';
import type { JobsStore } from '@/ui/state/jobsStore.js';

const DETAIL_FETCH_CONCURRENCY = 6;

export function isUnauthorizedError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

function needsDetailFetch(summary: JobSummaryDto): boolean {
  const status = parseJobStatus(summary.status);
  return status !== 'Done' && status !== 'Failed';
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let index = 0;
  const runWorker = async (): Promise<void> => {
    while (index < items.length) {
      const item = items[index];
      index += 1;
      if (item !== undefined) {
        await worker(item);
      }
    }
  };
  const poolSize = Math.min(concurrency, items.length);
  if (poolSize === 0) return;
  await Promise.all(Array.from({ length: poolSize }, () => runWorker()));
}

export async function hydrateJobs(
  listJobs: ListJobsService,
  getJob: GetJobService,
  store: JobsStore,
  registry: JobStreamRegistry,
): Promise<void> {
  store.setListError(null);
  let summaries: JobSummaryDto[];
  try {
    summaries = await listJobs.execute();
  } catch (err) {
    if (isUnauthorizedError(err)) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Failed to load jobs';
    store.setListError(message);
    return;
  }

  store.replaceAllSummaries(summaries);

  const toFetch = summaries.filter(needsDetailFetch);
  await runPool(toFetch, DETAIL_FETCH_CONCURRENCY, async (summary) => {
    try {
      const detail = await getJob.execute(jobId(summary.id));
      store.upsertFromDetail(detail);
    } catch {
      // Keep list summary when detail fetch fails for a single job.
    }
  });

  registry.sync();
}
