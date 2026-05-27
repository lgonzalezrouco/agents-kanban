import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

export function filterRepositorySummaries(
  repos: readonly RepositorySummary[],
  query?: string,
): RepositorySummary[] {
  const trimmedQuery = query?.trim();
  if (!trimmedQuery) return [...repos];

  const needle = trimmedQuery.toLowerCase();
  return repos.filter(
    (repo) =>
      repo.fullName.toLowerCase().includes(needle) || repo.name.toLowerCase().includes(needle),
  );
}
