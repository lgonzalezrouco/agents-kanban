import type { StatusFetcher, StatusResponse } from '../../shared/status';

export function createStatusFetcher(apiUrl: string, apiKey: string): StatusFetcher {
  return async (): Promise<StatusResponse> => {
    const base = apiUrl.replace(/\/$/, '');
    const url = base ? `${base}/api/status` : '/api/status';
    const res = await fetch(url, {
      headers: { 'X-Api-Key': apiKey },
    });
    if (!res.ok) {
      throw new Error(`Status request failed: ${res.status}`);
    }
    return (await res.json()) as StatusResponse;
  };
}
