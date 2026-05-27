import { describe, expect, it } from 'vitest';
import { createJobsStore } from '@/ui/state/jobsStore';
import { jobId } from '@/model/job/JobId';

describe('jobsStore', () => {
  it('appends JobProgressed lines to logTail with cap', () => {
    const store = createJobsStore();
    const id = jobId('job-1');
    store.upsertFromSummary({
      id: 'job-1',
      task: 'task',
      repository: 'o/r',
      status: 'Running',
    });
    store.applySseEvent('job-1', 'JobProgressed', {
      jobId: 'job-1',
      phase: 'plan',
      kind: 'assistant',
      text: 'hello',
    });
    const card = store.getSnapshot().get(id);
    expect(card?.logTail.join('\n')).toContain('hello');
    expect(card?.stage).toBe('Plan');
  });

  it('sets reviewFailedBanner on ReviewFailed', () => {
    const store = createJobsStore();
    const id = jobId('job-1');
    store.upsertFromSummary({
      id: 'job-1',
      task: 't',
      repository: 'o/r',
      status: 'Reviewing',
    });
    store.applySseEvent('job-1', 'ReviewFailed', {
      jobId: 'job-1',
      error: { message: 'reviewer down', code: 'review_error' },
    });
    expect(store.getSnapshot().get(id)?.reviewFailedBanner).toBe('reviewer down');
  });
});
