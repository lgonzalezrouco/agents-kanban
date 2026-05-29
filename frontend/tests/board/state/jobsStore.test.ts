import { describe, expect, it } from 'vitest';
import { createJobsStore } from '@/board/state/jobsStore';
import { jobId } from '@/model/job/JobId';

describe('jobsStore', () => {
  it('returns a stable board view reference until the store emits', () => {
    const store = createJobsStore();
    const before = store.getBoardViewState();
    expect(store.getBoardViewState()).toBe(before);

    store.setShowFailed(true);
    const after = store.getBoardViewState();
    expect(after).not.toBe(before);
    expect(after.showFailed).toBe(true);
    expect(store.getBoardViewState()).toBe(after);
  });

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
