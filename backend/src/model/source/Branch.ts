import { DomainError } from '@/model/error/DomainError.js';
import { err, ok } from '@/model/result/Result.js';
import type { Result } from '@/model/result/Result.js';
import { ValueObject } from '@/model/entity/ValueObject.js';

const INVALID_BRANCH_CHARS = /[\s~^:?*[\]\\]/;

export class Branch extends ValueObject<Branch> {
  private constructor(readonly value: string) {
    super();
  }

  static from(value: string): Branch {
    const result = Branch.parse(value);
    if (!result.ok) throw result.error;
    return result.value;
  }

  static parse(value: string): Result<Branch, DomainError> {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return err(new DomainError('Branch name cannot be empty'));
    }
    if (
      INVALID_BRANCH_CHARS.test(trimmed) ||
      trimmed.startsWith('.') ||
      trimmed.endsWith('.') ||
      trimmed.includes('..')
    ) {
      return err(new DomainError(`Invalid branch name: "${value}"`));
    }
    return ok(new Branch(trimmed));
  }

  equals(other: Branch): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
