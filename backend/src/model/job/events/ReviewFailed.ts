import { DomainEvent } from '../../shared/DomainEvent.js';
import type { JobId } from '../JobId.js';
import type { JobError } from '../JobError.js';

export class ReviewFailed extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly error: JobError,
  ) {
    super();
  }
}
