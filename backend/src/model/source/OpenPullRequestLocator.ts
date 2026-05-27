import type { OpenPullRequestSummary } from '@/model/source/OpenPullRequestSummary.js';
import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';

export interface OpenPullRequestLocator {
  findOpenPullRequest(
    repository: RepositoryUrl,
    headBranch: string,
  ): Promise<OpenPullRequestSummary | null>;
}
