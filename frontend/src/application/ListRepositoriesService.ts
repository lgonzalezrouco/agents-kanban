import type { RepositoriesApiPort } from '@/model/source/ports/RepositoriesApiPort.js';
import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

export class ListRepositoriesService {
  private readonly repositoriesApi: RepositoriesApiPort;

  constructor(repositoriesApi: RepositoriesApiPort) {
    this.repositoriesApi = repositoriesApi;
  }

  execute(query: string): Promise<RepositorySummary[]> {
    return this.repositoriesApi.listRepositories(query);
  }
}
