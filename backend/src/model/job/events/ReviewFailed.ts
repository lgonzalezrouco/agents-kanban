import { DomainEvent } from '@/model/entity/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';
import type { JobError } from '@/model/job/JobError.js';

export class ReviewFailed extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly error: JobError,
  ) {
    super();
  }
}
