import { DomainEvent } from '../../shared/DomainEvent.js';
import type { JobId } from '../JobId.js';
import type { Review } from '../../review/Review.js';

export class ReviewCompleted extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly review: Review,
  ) {
    super();
  }
}
