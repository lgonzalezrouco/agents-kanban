import { describe, expect, it, vi } from 'vitest';
import { CursorPlanService } from '@/infrastructure/sdk/CursorPlanService.js';
import { Job } from '@/model/job/Job.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { Plan } from '@/model/plan/Plan.js';
import { buildPipelineNoGate } from '../../application/helpers.js';

describe('CursorPlanService', () => {
  it('disposes the session when plan execution fails', async () => {
    const dispose = vi.fn().mockResolvedValue(undefined);
    const sessions = {
      getOrCreate: vi.fn().mockReturnValue({
        producePlan: vi.fn().mockRejectedValue(new Error('plan failed')),
      }),
      dispose,
    };
    const service = new CursorPlanService(sessions as never);
    const job = Job.create('task', RepositoryUrl.from('owner', 'repo'), buildPipelineNoGate());

    await expect(service.producePlan(job)).rejects.toThrow('plan failed');
    expect(dispose).toHaveBeenCalledWith(job.id);
  });

  it('keeps the session when plan execution succeeds', async () => {
    const dispose = vi.fn();
    const sessions = {
      getOrCreate: vi.fn().mockReturnValue({
        producePlan: vi.fn().mockResolvedValue(new Plan('## Plan', new Date())),
      }),
      dispose,
    };
    const service = new CursorPlanService(sessions as never);
    const job = Job.create('task', RepositoryUrl.from('owner', 'repo'), buildPipelineNoGate());

    await service.producePlan(job);
    expect(dispose).not.toHaveBeenCalled();
  });
});
