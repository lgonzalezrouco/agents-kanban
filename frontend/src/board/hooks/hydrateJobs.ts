import { isUnauthorizedError } from '@/model/error/isUnauthorizedError.js';
import { jobId } from '@/model/job/JobId.js';
import { parseJobStatus } from '@/model/job/JobStatus.js';
import type { JobSummaryDto } from '@/model/job/JobDtos.js';
import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { JobStreamRegistry } from '@/board/state/JobStreamRegistry.js';
import type { JobsStore } from '@/board/state/jobsStore.js';

const DETAIL_FETCH_CONCURRENCY = 6;

export { isUnauthorizedError };

function needsDetailFetch(summary: JobSummaryDto): boolean {
  const status = parseJobStatus(summary.status);
  return status !== 'Done' && status !== 'Failed';
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  if (items.length === 0) return;
  const limit = Math.min(concurrency, items.length);
  const batches: T[][] = [];
  for (let start = 0; start < items.length; start += limit) {
    batches.push(items.slice(start, start + limit));
  }
  await Promise.all(batches.map((batch) => Promise.all(batch.map((item) => worker(item)))));
}

/** List summaries first, then parallel detail for active jobs (PR8 hydration). */
export async function hydrateJobs(
  jobsApi: JobsApiPort,
  store: JobsStore,
  registry: JobStreamRegistry,
): Promise<void> {
  store.setListError(null);
  let summaries: JobSummaryDto[];
  try {
    summaries = await jobsApi.listJobs();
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
      const detail = await jobsApi.getJob(jobId(summary.id));
      store.upsertFromDetail(detail);
    } catch {
      // Keep list summary when detail fetch fails for a single job.
    }
  });

  registry.sync();
}
