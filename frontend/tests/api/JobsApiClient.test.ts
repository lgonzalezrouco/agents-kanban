import { describe, expect, it, vi } from 'vitest';
import { createJobsApiClient } from '@/api/JobsApiClient';

describe('JobsApiClient', () => {
  it('lists jobs with API key header', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ id: 'j1', task: 't', repository: 'o/r', status: 'Pending' }],
    });
    vi.stubGlobal('fetch', fetchMock);

    const client = createJobsApiClient('https://api.example.com', 'secret');
    const jobs = await client.listJobs();

    expect(jobs).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/jobs',
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-Api-Key': 'secret' }),
      }),
    );
  });

  it('approve returns job detail in one response', async () => {
    const detail = {
      id: 'j1',
      task: 't',
      repository: 'o/r',
      status: 'Running',
      plan: null,
      pullRequest: null,
      review: null,
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => detail,
    });
    vi.stubGlobal('fetch', fetchMock);

    const client = createJobsApiClient('https://api.example.com', 'secret');
    const job = await client.approveJob('j1');

    expect(job).toEqual(detail);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/jobs/j1/approve',
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
