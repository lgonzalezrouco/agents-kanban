import { DomainEvent } from '@/model/shared/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';
import type { Review } from '@/model/review/Review.js';

export class ReviewCompleted extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly review: Review,
  ) {
    super();
  }
}
