import type { RepositoriesApiPort } from '@/model/source/ports/RepositoriesApiPort.js';
import type { RepositorySummary } from '@/model/source/RepositorySummary.js';
import { readJson } from './apiError.js';

export function createRepositoriesApiClient(baseUrl: string, apiKey: string): RepositoriesApiPort {
  const base = baseUrl.replace(/\/$/, '');
  return {
    async listRepositories(query: string): Promise<RepositorySummary[]> {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      const qs = params.toString();
      const url = qs ? `${base}/repositories?${qs}` : `${base}/repositories`;
      const res = await fetch(url, { headers: { 'X-Api-Key': apiKey } });
      return readJson<RepositorySummary[]>(res);
    },
  };
}
