import type { DomainEvent } from '@/model/entity/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';

export interface EventPublisher {
  dispatch(jobId: JobId, events: readonly DomainEvent[]): Promise<void>;
}
