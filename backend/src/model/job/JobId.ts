import { DomainError } from '@/model/error/DomainError.js';
import { err, ok } from '@/model/result/Result.js';
import type { Result } from '@/model/result/Result.js';
import { ValueObject } from '@/model/entity/ValueObject.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class JobId extends ValueObject<JobId> {
  private constructor(readonly value: string) {
    super();
  }

  static generate(): JobId {
    return new JobId(crypto.randomUUID());
  }

  static from(value: string): JobId {
    const result = JobId.parse(value);
    if (!result.ok) throw result.error;
    return result.value;
  }

  static parse(value: string): Result<JobId, DomainError> {
    if (!UUID_RE.test(value)) {
      return err(new DomainError(`Invalid JobId: "${value}"`));
    }
    return ok(new JobId(value));
  }

  equals(other: JobId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
