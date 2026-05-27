import { describe, expect, it } from 'vitest';
import { columnForStatus } from '@/model/job/columnForStatus';

describe('columnForStatus', () => {
  it('maps active statuses to kanban columns', () => {
    expect(columnForStatus('Pending', false)).toBe('pending');
    expect(columnForStatus('Running', false)).toBe('running');
    expect(columnForStatus('Reviewing', false)).toBe('running');
    expect(columnForStatus('WaitingApproval', false)).toBe('waitingApproval');
    expect(columnForStatus('Done', false)).toBe('done');
  });

  it('hides Failed unless showFailed is true', () => {
    expect(columnForStatus('Failed', false)).toBe(null);
    expect(columnForStatus('Failed', true)).toBe('done');
  });
});
