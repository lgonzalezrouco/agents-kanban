import { describe, expect, it } from 'vitest';
import { createJobsStore } from '@/board/state/jobsStore';
import { jobId } from '@/model/job/JobId';

describe('jobsStore', () => {
  it('replaces summaries and preserves log tail on refresh', () => {
    const store = createJobsStore();
    const id = jobId('j1');
    store.upsertFromSummary({ id: 'j1', task: 't', repository: 'o/r', status: 'Running' });
    store.applySseEvent('j1', 'JobProgressed', { text: 'line1' });
    store.replaceAllSummaries([{ id: 'j1', task: 't2', repository: 'o/r', status: 'Running' }]);
    const card = store.getSnapshot().get(id);
    expect(card?.task).toBe('t2');
    expect(card?.logTail.join('\n')).toContain('line1');
  });
});
