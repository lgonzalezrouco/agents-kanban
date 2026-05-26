type StatusName =
  | 'Pending'
  | 'Running'
  | 'WaitingApproval'
  | 'Reviewing'
  | 'Done'
  | 'Failed';

const TRANSITIONS: Readonly<Record<StatusName, readonly StatusName[]>> = {
  Pending: ['Running', 'Failed'],
  Running: ['WaitingApproval', 'Reviewing', 'Done', 'Failed'],
  WaitingApproval: ['Running', 'Failed'],
  Reviewing: ['Done', 'Failed'],
  Done: [],
  Failed: [],
};

export class JobStatus {
  private constructor(readonly name: StatusName) {}

  static readonly Pending = new JobStatus('Pending');
  static readonly Running = new JobStatus('Running');
  static readonly WaitingApproval = new JobStatus('WaitingApproval');
  static readonly Reviewing = new JobStatus('Reviewing');
  static readonly Done = new JobStatus('Done');
  static readonly Failed = new JobStatus('Failed');

  canTransitionTo(next: JobStatus): boolean {
    return TRANSITIONS[this.name].includes(next.name);
  }

  equals(other: JobStatus): boolean {
    return this.name === other.name;
  }

  toString(): string {
    return this.name;
  }
}
