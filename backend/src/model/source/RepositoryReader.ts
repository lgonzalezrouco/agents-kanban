import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

export interface RepositoryReader {
  listUserRepos(query?: string): Promise<RepositorySummary[]>;
}
