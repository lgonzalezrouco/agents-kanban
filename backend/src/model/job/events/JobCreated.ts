import { DomainEvent } from '@/model/entity/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';

export class JobCreated extends DomainEvent {
  constructor(readonly jobId: JobId) {
    super();
  }
}
