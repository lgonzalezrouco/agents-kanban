import type { JobStatus } from './JobStatus.js';
import type { KanbanColumn } from './KanbanColumn.js';

export function columnForStatus(status: JobStatus, showFailed: boolean): KanbanColumn | null {
  if (status === 'Failed') {
    return showFailed ? 'done' : null;
  }
  switch (status) {
    case 'Pending':
      return 'pending';
    case 'Running':
    case 'Reviewing':
      return 'running';
    case 'WaitingApproval':
      return 'waitingApproval';
    case 'Done':
      return 'done';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
