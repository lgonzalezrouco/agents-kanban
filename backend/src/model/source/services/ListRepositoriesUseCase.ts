import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

export interface ListRepositoriesUseCase {
  execute(input: { query?: string }): Promise<RepositorySummary[]>;
}
