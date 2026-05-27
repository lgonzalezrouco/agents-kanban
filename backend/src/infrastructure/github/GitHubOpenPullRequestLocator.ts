import { z } from 'zod';
import type { OpenPullRequestLocator } from '@/model/source/OpenPullRequestLocator.js';
import type { OpenPullRequestSummary } from '@/model/source/OpenPullRequestSummary.js';
import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { GitHubApiTransport } from '@/infrastructure/github/GitHubApiTransport.js';

const pullRequestSchema = z.object({
  number: z.number().int().positive(),
  html_url: z.string().min(1),
  head: z.object({
    ref: z.string().min(1),
  }),
});

const pullRequestListSchema = z.array(pullRequestSchema);

export class GitHubOpenPullRequestLocator implements OpenPullRequestLocator {
  constructor(private readonly api: GitHubApiTransport) {}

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

    const response = await this.api.request(url.toString());
    const body: unknown = await response.json();
    if (!response.ok) {
      throw this.api.formatApiError('findOpenPullRequest', response.status, body);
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
}
