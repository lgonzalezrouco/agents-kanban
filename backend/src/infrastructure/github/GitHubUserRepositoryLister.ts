import { z } from 'zod';
import type { RepositoryReader } from '@/model/source/RepositoryReader.js';
import { RepositorySummary } from '@/model/source/RepositorySummary.js';
import { filterRepositorySummaries } from '@/model/source/filterRepositorySummaries.js';
import type { GitHubApiTransport } from '@/infrastructure/github/GitHubApiTransport.js';

const userRepoSchema = z.object({
  full_name: z.string().min(1),
  name: z.string().min(1),
  owner: z.object({
    login: z.string().min(1),
  }),
  html_url: z.string().min(1),
  private: z.boolean(),
  pushed_at: z.string().min(1),
});

const userRepoListSchema = z.array(userRepoSchema);

export class GitHubUserRepositoryLister implements RepositoryReader {
  constructor(private readonly api: GitHubApiTransport) {}

  async listUserRepos(query?: string): Promise<RepositorySummary[]> {
    const url = new URL('https://api.github.com/user/repos');
    url.searchParams.set('per_page', '100');
    url.searchParams.set('sort', 'pushed');

    const response = await this.api.request(url.toString());
    const body: unknown = await response.json();
    if (!response.ok) {
      throw this.api.formatApiError('listUserRepos', response.status, body);
    }

    const repos = userRepoListSchema
      .parse(body)
      .map((repo) =>
        RepositorySummary.from(
          repo.full_name,
          repo.owner.login,
          repo.name,
          repo.html_url,
          repo.private,
          new Date(repo.pushed_at),
        ),
      );

    return filterRepositorySummaries(repos, query);
  }
}
