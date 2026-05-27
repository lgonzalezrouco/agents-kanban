import { DomainError } from '@/model/error/DomainError.js';
import { err, ok } from '@/model/result/Result.js';
import type { Result } from '@/model/result/Result.js';
import { ValueObject } from '@/model/entity/ValueObject.js';

const SEGMENT_RE = /^[A-Za-z0-9._-]+$/;

export class RepositoryUrl extends ValueObject<RepositoryUrl> {
  private constructor(
    readonly owner: string,
    readonly repo: string,
  ) {
    super();
  }

  static from(owner: string, repo: string): RepositoryUrl {
    const result = RepositoryUrl.tryCreate(owner, repo);
    if (!result.ok) throw result.error;
    return result.value;
  }

  static parse(input: string): Result<RepositoryUrl, DomainError> {
    const trimmed = input.trim().replace(/\.git$/, '');

    const githubPrefix = 'https://github.com/';
    const normalized = trimmed.startsWith(githubPrefix)
      ? trimmed.slice(githubPrefix.length)
      : trimmed;

    const parts = normalized.split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return err(new DomainError(`Cannot parse RepositoryUrl from: "${input}"`));
    }

    return RepositoryUrl.tryCreate(parts[0], parts[1]);
  }

  private static tryCreate(owner: string, repo: string): Result<RepositoryUrl, DomainError> {
    if (!SEGMENT_RE.test(owner)) {
      return err(new DomainError(`Invalid owner: "${owner}"`));
    }
    if (!SEGMENT_RE.test(repo)) {
      return err(new DomainError(`Invalid repo: "${repo}"`));
    }
    return ok(new RepositoryUrl(owner, repo));
  }

  equals(other: RepositoryUrl): boolean {
    return this.owner === other.owner && this.repo === other.repo;
  }

  toString(): string {
    return `${this.owner}/${this.repo}`;
  }
}
