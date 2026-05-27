import type { ListRepositoriesUseCase } from '@/model/source/services/ListRepositoriesUseCase.js';
import type { RepositoryReader } from '@/model/source/RepositoryReader.js';
import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

export class ListRepositoriesUseCaseImpl implements ListRepositoriesUseCase {
  constructor(private readonly repositories: RepositoryReader) {}

  async execute(input: { query?: string }): Promise<RepositorySummary[]> {
    return this.repositories.listUserRepos(input.query);
  }
}
