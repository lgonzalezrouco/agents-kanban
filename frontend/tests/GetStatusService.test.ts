import { describe, expect, it, vi } from 'vitest';
import { GetStatusService } from '../src/application/GetStatusService';

describe('GetStatusService', () => {
  it('returns status from fetcher', async () => {
    const fetcher = vi.fn().mockResolvedValue({
      status: 'ok',
      service: 'agent-dashboard-backend',
    });
    const service = new GetStatusService(fetcher);
    const result = await service.getStatus();
    expect(result).toEqual({
      status: 'ok',
      service: 'agent-dashboard-backend',
    });
  });

  it('propagates fetcher errors', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('network down'));
    const service = new GetStatusService(fetcher);
    await expect(service.getStatus()).rejects.toThrow('network down');
  });
});
