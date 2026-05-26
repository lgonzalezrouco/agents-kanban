import { DomainEvent } from '../../shared/DomainEvent.js';
import type { JobId } from '../JobId.js';

export class JobApproved extends DomainEvent {
  constructor(readonly jobId: JobId) {
    super();
  }
}
