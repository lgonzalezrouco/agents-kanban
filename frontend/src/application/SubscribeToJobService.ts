import type { JobEventStreamPort } from '@/model/job/ports/JobEventStreamPort.js';
import type { JobId } from '@/model/job/JobId.js';

export class SubscribeToJobService {
  constructor(private readonly stream: JobEventStreamPort) {}

  connect(
    jobId: JobId,
    lastEventId: string | undefined,
    handlers: Parameters<JobEventStreamPort['connect']>[2],
  ): () => void {
    return this.stream.connect(jobId, lastEventId, handlers);
  }
}
