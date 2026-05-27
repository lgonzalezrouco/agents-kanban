import { z } from 'zod';
import type { DefaultBranchReader } from '@/model/source/DefaultBranchReader.js';
import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { GitHubApiTransport } from '@/infrastructure/github/GitHubApiTransport.js';

const repositorySchema = z.object({
  default_branch: z.string().min(1),
});

export class GitHubDefaultBranchReader implements DefaultBranchReader {
  constructor(private readonly api: GitHubApiTransport) {}

  async getDefaultBranch(repository: RepositoryUrl): Promise<string> {
    const response = await this.api.request(
      `https://api.github.com/repos/${repository.owner}/${repository.repo}`,
    );
    const body: unknown = await response.json();
    if (!response.ok) {
      throw this.api.formatApiError('getDefaultBranch', response.status, body);
    }
    return repositorySchema.parse(body).default_branch;
  }
}
