import { useCallback, useRef, useState } from 'react';
import { repositoriesApi } from '@/config/container.js';
import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

const DEBOUNCE_MS = 300;

export function useRepositorySearch(): {
  debouncedQuery: string;
  repositories: RepositorySummary[];
  repoSearchError: string | null;
  scheduleSearch: (query: string) => void;
  clearSearch: () => void;
} {
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [repositories, setRepositories] = useState<RepositorySummary[]>([]);
  const [repoSearchError, setRepoSearchError] = useState<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fetchGenerationRef = useRef(0);

  const clearSearch = useCallback((): void => {
    clearTimeout(debounceTimerRef.current);
    fetchGenerationRef.current += 1;
    setDebouncedQuery('');
    setRepositories([]);
    setRepoSearchError(null);
  }, []);

  const scheduleSearch = useCallback((query: string): void => {
    clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(query);
      const generation = ++fetchGenerationRef.current;
      setRepoSearchError(null);
      void repositoriesApi
        .listRepositories(query)
        .then((results) => {
          if (generation === fetchGenerationRef.current) {
            setRepositories(results);
          }
        })
        .catch((err: unknown) => {
          if (generation === fetchGenerationRef.current) {
            setRepositories([]);
            setRepoSearchError(err instanceof Error ? err.message : 'Repository search failed');
          }
        });
    }, DEBOUNCE_MS);
  }, []);

  return { debouncedQuery, repositories, repoSearchError, scheduleSearch, clearSearch };
}
