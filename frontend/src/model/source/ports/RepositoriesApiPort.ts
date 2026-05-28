import type { RepositorySummary } from '../RepositorySummary.js';

export type RepositoriesApiPort = {
  listRepositories(query: string): Promise<RepositorySummary[]>;
};
