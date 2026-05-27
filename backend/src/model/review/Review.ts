import { DomainError } from '@/model/error/DomainError.js';
import { ValueObject } from '@/model/entity/ValueObject.js';
import type { ReviewerModel } from '@/model/job/ReviewerConfig.js';

export class Review extends ValueObject<Review> {
  constructor(
    readonly markdown: string,
    readonly model: ReviewerModel,
    readonly completedAt: Date,
  ) {
    super();
    if (markdown.trim().length === 0) {
      throw new DomainError('Review markdown cannot be empty');
    }
  }

  equals(other: Review): boolean {
    return (
      this.markdown === other.markdown &&
      this.model === other.model &&
      this.completedAt.getTime() === other.completedAt.getTime()
    );
  }
}
