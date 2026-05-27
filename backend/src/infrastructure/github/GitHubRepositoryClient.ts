import { z } from 'zod';
import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { DomainError } from '@/model/error/DomainError.js';
import { Branch } from '@/model/source/Branch.js';
import { PullRequest } from '@/model/source/PullRequest.js';

const repositorySchema = z.object({
  default_branch: z.string().min(1),
});

const pullRequestSchema = z.object({
  number: z.number().int().positive(),
  html_url: z.string().min(1),
  head: z.object({
    ref: z.string().min(1),
  }),
});

const pullRequestListSchema = z.array(pullRequestSchema);

export type OpenPullRequestSummary = {
  readonly number: number;
  readonly url: string;
  readonly branch: string;
};

export class GitHubRepositoryClient {
  constructor(private readonly token: string) {}

  async getDefaultBranch(repository: RepositoryUrl): Promise<string> {
    const response = await this.request(
      `https://api.github.com/repos/${repository.owner}/${repository.repo}`,
    );
    const body: unknown = await response.json();
    if (!response.ok) {
      throw new DomainError(this.formatApiError('getDefaultBranch', response.status, body));
    }
    return repositorySchema.parse(body).default_branch;
  }

  async findOpenPullRequest(
    repository: RepositoryUrl,
    headBranch: string,
  ): Promise<OpenPullRequestSummary | null> {
    const head = `${repository.owner}:${headBranch}`;
    const url = new URL(
      `https://api.github.com/repos/${repository.owner}/${repository.repo}/pulls`,
    );
    url.searchParams.set('state', 'open');
    url.searchParams.set('head', head);
    url.searchParams.set('per_page', '5');

    const response = await this.request(url.toString());
    const body: unknown = await response.json();
    if (!response.ok) {
      throw new DomainError(this.formatApiError('findOpenPullRequest', response.status, body));
    }

    const pulls = pullRequestListSchema.parse(body);
    const match = pulls[0];
    if (!match) return null;

    return {
      number: match.number,
      url: match.html_url,
      branch: match.head.ref,
    };
  }

  toPullRequest(summary: OpenPullRequestSummary): PullRequest {
    return PullRequest.from(summary.number, summary.url, Branch.from(summary.branch));
  }

  private async request(url: string): Promise<Response> {
    return fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${this.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
  }

  private formatApiError(operation: string, status: number, body: unknown): string {
    const apiMessage = this.readApiMessage(body);
    const message = apiMessage ?? 'GitHub API request failed';
    return `GitHub ${operation} failed (${status}): ${message}`;
  }

  private readApiMessage(body: unknown): string | undefined {
    if (typeof body !== 'object' || body === null || !('message' in body)) {
      return undefined;
    }
    const raw = body.message;
    return typeof raw === 'string' ? raw : undefined;
  }
}
