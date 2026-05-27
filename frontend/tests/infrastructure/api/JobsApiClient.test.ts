import { afterEach, describe, expect, it, vi } from 'vitest';
import { createJobsApiClient } from '@/infrastructure/api/JobsApiClient';

describe('JobsApiClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists jobs with X-Api-Key', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ id: 'j1', task: 't', repository: 'o/r', status: 'Pending' }],
    });
    vi.stubGlobal('fetch', fetchMock);

    const client = createJobsApiClient('https://api.example', 'secret');
    const jobs = await client.listJobs();

    expect(jobs).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith('https://api.example/jobs', {
      headers: { 'X-Api-Key': 'secret' },
    });
  });

  it('throws ApiError on 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401, statusText: 'Unauthorized' }),
    );
    const client = createJobsApiClient('https://api.example', 'secret');
    await expect(client.listJobs()).rejects.toMatchObject({ status: 401 });
  });
});
