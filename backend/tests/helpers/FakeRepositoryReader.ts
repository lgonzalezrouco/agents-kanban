import type { RepositoryReader } from '@/model/source/RepositoryReader.js';
import type { RepositorySummary } from '@/model/source/RepositorySummary.js';
import { filterRepositorySummaries } from '@/model/source/filterRepositorySummaries.js';

export class FakeRepositoryReader implements RepositoryReader {
  private repos: RepositorySummary[] = [];

  setRepos(repos: RepositorySummary[]): void {
    this.repos = repos;
  }

  async listUserRepos(query?: string): Promise<RepositorySummary[]> {
    return filterRepositorySummaries(this.repos, query);
  }
}
