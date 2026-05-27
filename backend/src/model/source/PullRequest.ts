import { DomainError } from '@/model/error/DomainError.js';
import { err, ok } from '@/model/result/Result.js';
import type { Result } from '@/model/result/Result.js';
import { ValueObject } from '@/model/entity/ValueObject.js';
import { Branch } from '@/model/source/Branch.js';
import type { Branch as BranchType } from '@/model/source/Branch.js';
import type { OpenPullRequestSummary } from '@/model/source/OpenPullRequestSummary.js';

export class PullRequest extends ValueObject<PullRequest> {
  private constructor(
    readonly number: number,
    readonly url: string,
    readonly branch: BranchType,
  ) {
    super();
  }

  static fromOpenSummary(summary: OpenPullRequestSummary): PullRequest {
    return PullRequest.from(summary.number, summary.url, Branch.from(summary.branch));
  }

  static from(number: number, url: string, branch: BranchType): PullRequest {
    if (!Number.isInteger(number) || number <= 0) {
      throw new DomainError(`Invalid PR number: ${number}`);
    }
    const trimmedUrl = url.trim();
    if (trimmedUrl.length === 0) {
      throw new DomainError('PR url cannot be empty');
    }
    return new PullRequest(number, trimmedUrl, branch);
  }

  static parse(input: {
    number: number;
    url: string;
    branch: string;
  }): Result<PullRequest, DomainError> {
    const branchResult = Branch.parse(input.branch);
    if (!branchResult.ok) return branchResult;
    return PullRequest.tryCreate(input.number, input.url, branchResult.value);
  }

  private static tryCreate(
    number: number,
    url: string,
    branch: BranchType,
  ): Result<PullRequest, DomainError> {
    if (!Number.isInteger(number) || number <= 0) {
      return err(new DomainError(`Invalid PR number: ${number}`));
    }
    const trimmedUrl = url.trim();
    if (trimmedUrl.length === 0) {
      return err(new DomainError('PR url cannot be empty'));
    }
    return ok(new PullRequest(number, trimmedUrl, branch));
  }

  equals(other: PullRequest): boolean {
    return (
      this.number === other.number && this.url === other.url && this.branch.equals(other.branch)
    );
  }
}
