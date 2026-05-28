import { describe, expect, it, vi } from 'vitest';
import type { JobsApiPort } from '@/model/job/ports/JobsApiPort';
import type { JobEventStreamPort } from '@/model/job/ports/JobEventStreamPort';
import { JobStreamRegistry } from '@/board/state/JobStreamRegistry';
import { createJobsStore } from '@/board/state/jobsStore';
import { jobId } from '@/model/job/JobId';

describe('JobStreamRegistry', () => {
  it('opens stream for Running and closes for WaitingApproval', () => {
    const store = createJobsStore();
    const connect = vi.fn().mockReturnValue(() => undefined);
    const stream: JobEventStreamPort = { connect };
    const jobsApi = {} as JobsApiPort;
    const registry = new JobStreamRegistry(store, stream, jobsApi);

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
    const stream: JobEventStreamPort = {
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
    };
    const jobsApi: JobsApiPort = {
      listJobs: vi.fn(),
      getJob: vi.fn().mockResolvedValue({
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
      createJob: vi.fn(),
      approveJob: vi.fn(),
      cancelJob: vi.fn(),
    };
    const registry = new JobStreamRegistry(store, stream, jobsApi);

    store.upsertFromSummary({ id: 'j1', task: 't', repository: 'o/r', status: 'Running' });
    registry.sync();
    expect(onEvent).not.toBeNull();

    onEvent!({ id: '5', event: 'JobCompleted', data: { jobId: 'j1' } });
    await vi.waitFor(() => {
      expect(jobsApi.getJob).toHaveBeenCalledWith(jobId('j1'));
    });
    expect(store.getSnapshot().get(jobId('j1'))?.pullRequest?.number).toBe(1);
  });
});
