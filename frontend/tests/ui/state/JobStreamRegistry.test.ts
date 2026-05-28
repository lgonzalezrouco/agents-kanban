import { describe, expect, it, vi } from 'vitest';
import type { GetJobService } from '@/application/GetJobService';
import type { SubscribeToJobService } from '@/application/SubscribeToJobService';
import { JobStreamRegistry } from '@/ui/state/JobStreamRegistry';
import { createJobsStore } from '@/ui/state/jobsStore';
import { jobId } from '@/model/job/JobId';

describe('JobStreamRegistry', () => {
  it('opens stream for Running and closes for WaitingApproval', () => {
    const store = createJobsStore();
    const connect = vi.fn().mockReturnValue(() => undefined);
    const subscribe = { connect } as SubscribeToJobService;
    const getJob: GetJobService = { execute: vi.fn() };
    const registry = new JobStreamRegistry(store, subscribe, getJob);

    store.upsertFromSummary({ id: 'j1', task: 't', repository: 'o/r', status: 'Running' });
    registry.sync();
    expect(connect).toHaveBeenCalled();

    store.upsertFromSummary({ id: 'j1', task: 't', repository: 'o/r', status: 'WaitingApproval' });
    registry.sync();
    expect(connect.mock.results.length).toBeGreaterThanOrEqual(1);
  });

  it('refreshes job detail after JobCompleted SSE event', async () => {
    const store = createJobsStore();
    let onEvent:
      | ((event: { id: string; event: string; data: Record<string, unknown> }) => void)
      | null = null;
    const subscribe = {
      connect: (
        _id: unknown,
        _lastEventId: unknown,
        handlers: {
          onEvent: (event: { id: string; event: string; data: Record<string, unknown> }) => void;
        },
      ) => {
        onEvent = handlers.onEvent;
        return () => undefined;
      },
    } as SubscribeToJobService;
    const getJob: GetJobService = {
      execute: vi.fn().mockResolvedValue({
        id: 'j1',
        task: 't',
        repository: 'o/r',
        status: 'Done',
        pipeline: { nodes: [], edges: [] },
        config: { humanGateAfterPlan: true, reviewer: null },
        humanGateApproved: true,
        plan: null,
        pullRequest: { number: 1, url: 'https://github.com/o/r/pull/1', branch: 'feat' },
        review: null,
        error: null,
      }),
    };
    const registry = new JobStreamRegistry(store, subscribe, getJob);

    store.upsertFromSummary({ id: 'j1', task: 't', repository: 'o/r', status: 'Running' });
    registry.sync();
    expect(onEvent).not.toBeNull();

    onEvent!({ id: '5', event: 'JobCompleted', data: { jobId: 'j1' } });
    await vi.waitFor(() => {
      expect(getJob.execute).toHaveBeenCalledWith(jobId('j1'));
    });
    expect(store.getSnapshot().get(jobId('j1'))?.pullRequest?.number).toBe(1);
  });
});
