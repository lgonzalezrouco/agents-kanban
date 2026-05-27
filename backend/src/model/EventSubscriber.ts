import type { JobId } from '@/model/job/JobId.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';

export interface BufferedEvent {
  readonly seq: number;
  readonly event: DomainEvent;
}

export interface EventSubscriber {
  subscribe(jobId: JobId, lastEventId?: number): AsyncIterable<BufferedEvent>;
}
