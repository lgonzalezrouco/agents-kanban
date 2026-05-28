import { useEffect, useState } from 'react';
import { repositoriesApi } from '@/config/container.js';
import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

export function useRepositorySearch(
  open: boolean,
  repoQuery: string,
): {
  debouncedQuery: string;
  repositories: RepositorySummary[];
  repoSearchError: string | null;
} {
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [repositories, setRepositories] = useState<RepositorySummary[]>([]);
  const [repoSearchError, setRepoSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setDebouncedQuery(repoQuery), 300);
    return () => clearTimeout(timer);
  }, [open, repoQuery]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      setRepoSearchError(null);
      try {
        const results = await repositoriesApi.listRepositories(debouncedQuery);
        if (!cancelled) setRepositories(results);
      } catch (err) {
        if (!cancelled) {
          setRepositories([]);
          setRepoSearchError(err instanceof Error ? err.message : 'Repository search failed');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, debouncedQuery]);

  return { debouncedQuery, repositories, repoSearchError };
}
