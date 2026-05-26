import { DomainEvent } from '../../shared/DomainEvent.js';
import type { JobId } from '../JobId.js';

export class JobCreated extends DomainEvent {
  constructor(readonly jobId: JobId) {
    super();
  }
}
