import { describe, expect, it, vi } from 'vitest';
import { CursorImplementService } from '@/infrastructure/sdk/CursorImplementService.js';
import { Job } from '@/model/job/Job.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { Plan } from '@/model/plan/Plan.js';
import { PullRequest } from '@/model/source/PullRequest.js';
import { Branch } from '@/model/source/Branch.js';
import { buildPipelineNoGate } from '../../application/helpers.js';

describe('CursorImplementService', () => {
  it('disposes the session after implement completes', async () => {
    const pr = PullRequest.from(1, 'https://github.com/o/r/pull/1', Branch.from('cursor/job'));
    const dispose = vi.fn().mockResolvedValue(undefined);
    const sessions = {
      getOrCreate: vi.fn().mockReturnValue({
        implementPlan: vi.fn().mockResolvedValue(pr),
      }),
      dispose,
    };
    const service = new CursorImplementService(sessions as never);
    const job = Job.create('task', RepositoryUrl.from('owner', 'repo'), buildPipelineNoGate());
    job.start();
    job.recordPlan(new Plan('## Plan', new Date()));

    const result = await service.implementPlan(job);
    expect(result).toBe(pr);
    expect(dispose).toHaveBeenCalledWith(job.id);
  });

  it('disposes the session when implement fails', async () => {
    const dispose = vi.fn().mockResolvedValue(undefined);
    const sessions = {
      getOrCreate: vi.fn().mockReturnValue({
        implementPlan: vi.fn().mockRejectedValue(new Error('implement failed')),
      }),
      dispose,
    };
    const service = new CursorImplementService(sessions as never);
    const job = Job.create('task', RepositoryUrl.from('owner', 'repo'), buildPipelineNoGate());
    job.start();
    job.recordPlan(new Plan('## Plan', new Date()));

    await expect(service.implementPlan(job)).rejects.toThrow('implement failed');
    expect(dispose).toHaveBeenCalledWith(job.id);
  });
});
