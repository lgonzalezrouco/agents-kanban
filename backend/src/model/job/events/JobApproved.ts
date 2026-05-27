import { DomainEvent } from '@/model/entity/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';

export class JobApproved extends DomainEvent {
  constructor(readonly jobId: JobId) {
    super();
  }
}
