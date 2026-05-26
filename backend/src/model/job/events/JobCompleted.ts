import { DomainEvent } from '../../shared/DomainEvent.js';
import type { JobId } from '../JobId.js';

export class JobCompleted extends DomainEvent {
  constructor(readonly jobId: JobId) {
    super();
  }
}
