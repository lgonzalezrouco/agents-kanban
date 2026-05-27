import { DomainError } from '@/model/error/DomainError.js';
import { ValueObject } from '@/model/entity/ValueObject.js';

export class Plan extends ValueObject<Plan> {
  constructor(
    readonly markdown: string,
    readonly producedAt: Date,
  ) {
    super();
    if (markdown.trim().length === 0) {
      throw new DomainError('Plan markdown cannot be empty');
    }
  }

  equals(other: Plan): boolean {
    return (
      this.markdown === other.markdown && this.producedAt.getTime() === other.producedAt.getTime()
    );
  }
}
