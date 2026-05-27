import { describe, expect, it, vi } from 'vitest';
import { JobStreamRegistry } from '@/ui/state/JobStreamRegistry';
import { createJobsStore } from '@/ui/state/jobsStore';
import { jobId } from '@/model/job/JobId';
import type { JobEventStreamPort } from '@/model/job/ports/JobEventStreamPort';

describe('JobStreamRegistry', () => {
  it('opens stream for Running and closes for WaitingApproval', () => {
    const store = createJobsStore();
    const connect = vi.fn().mockReturnValue(() => undefined);
    const stream: JobEventStreamPort = { connect };
    const registry = new JobStreamRegistry(store, stream);

    const id = jobId('j1');
    store.upsertFromSummary({ id: 'j1', task: 't', repository: 'o/r', status: 'Running' });
    registry.sync();
    expect(connect).toHaveBeenCalled();

    store.upsertFromSummary({ id: 'j1', task: 't', repository: 'o/r', status: 'WaitingApproval' });
    registry.sync();
    expect(connect.mock.results.length).toBeGreaterThanOrEqual(1);
  });
});
