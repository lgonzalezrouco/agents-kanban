import { describe, expect, it, vi } from 'vitest';
import { ListJobsService } from '@/application/ListJobsService';
import type { JobsApiPort } from '@/model/job/ports/JobsApiPort';

describe('ListJobsService', () => {
  it('delegates to JobsApiPort', async () => {
    const api: JobsApiPort = {
      listJobs: vi.fn().mockResolvedValue([]),
      getJob: vi.fn(),
      createJob: vi.fn(),
      approveJob: vi.fn(),
      cancelJob: vi.fn(),
    };
    const service = new ListJobsService(api);
    await service.execute();
    expect(api.listJobs).toHaveBeenCalledOnce();
  });
});
