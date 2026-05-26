import { describe, expect, it } from 'vitest';
import { JobStatus } from '../../../src/model/job/JobStatus.js';

describe('JobStatus transitions', () => {
  it('Pending → Running', () => {
    expect(JobStatus.Pending.canTransitionTo(JobStatus.Running)).toBe(true);
  });

  it('Pending → Failed', () => {
    expect(JobStatus.Pending.canTransitionTo(JobStatus.Failed)).toBe(true);
  });

  it('Pending cannot go to WaitingApproval directly', () => {
    expect(JobStatus.Pending.canTransitionTo(JobStatus.WaitingApproval)).toBe(false);
  });

  it('Running → WaitingApproval', () => {
    expect(JobStatus.Running.canTransitionTo(JobStatus.WaitingApproval)).toBe(true);
  });

  it('Running → Reviewing', () => {
    expect(JobStatus.Running.canTransitionTo(JobStatus.Reviewing)).toBe(true);
  });

  it('Running → Done', () => {
    expect(JobStatus.Running.canTransitionTo(JobStatus.Done)).toBe(true);
  });

  it('Running → Failed', () => {
    expect(JobStatus.Running.canTransitionTo(JobStatus.Failed)).toBe(true);
  });

  it('WaitingApproval → Running', () => {
    expect(JobStatus.WaitingApproval.canTransitionTo(JobStatus.Running)).toBe(true);
  });

  it('WaitingApproval → Failed', () => {
    expect(JobStatus.WaitingApproval.canTransitionTo(JobStatus.Failed)).toBe(true);
  });

  it('WaitingApproval cannot go to Done directly', () => {
    expect(JobStatus.WaitingApproval.canTransitionTo(JobStatus.Done)).toBe(false);
  });

  it('Reviewing → Done', () => {
    expect(JobStatus.Reviewing.canTransitionTo(JobStatus.Done)).toBe(true);
  });

  it('Reviewing → Failed', () => {
    expect(JobStatus.Reviewing.canTransitionTo(JobStatus.Failed)).toBe(true);
  });

  it('Done is terminal', () => {
    expect(JobStatus.Done.canTransitionTo(JobStatus.Failed)).toBe(false);
    expect(JobStatus.Done.canTransitionTo(JobStatus.Running)).toBe(false);
  });

  it('Failed is terminal', () => {
    expect(JobStatus.Failed.canTransitionTo(JobStatus.Done)).toBe(false);
    expect(JobStatus.Failed.canTransitionTo(JobStatus.Running)).toBe(false);
  });

  it('toString() returns the status name', () => {
    expect(JobStatus.Running.toString()).toBe('Running');
    expect(JobStatus.WaitingApproval.toString()).toBe('WaitingApproval');
  });
});
