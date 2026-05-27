import type { JobId } from '@/model/job/JobId.js';
import type { Result } from '@/model/result/Result.js';
import type { BufferedEvent } from '@/model/EventSubscriber.js';

export type JobEventStream = AsyncIterable<BufferedEvent>;

export interface StreamJobEventsCommand {
  readonly jobId: JobId;
  readonly lastEventId?: number;
}

export interface StreamJobEventsUseCase {
  execute(command: StreamJobEventsCommand): Promise<Result<JobEventStream, 'not_found'>>;
}
