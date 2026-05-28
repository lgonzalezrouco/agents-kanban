import { useSyncExternalStore } from 'react';
import { jobsStore } from '@/config/container.js';
import { columnForStatus } from '@/model/job/columnForStatus.js';
import type { KanbanColumn } from '@/model/job/KanbanColumn.js';
import type { JobCardState } from '@/model/job/JobCardState.js';

export function useJobs(): {
  showFailed: boolean;
  setShowFailed: (show: boolean) => void;
  listError: string | null;
  columns: Record<KanbanColumn, JobCardState[]>;
} {
  const { snapshot, showFailed, listError } = useSyncExternalStore(
    (listener) => jobsStore.subscribe(listener),
    () => jobsStore.getBoardViewState(),
    () => jobsStore.getBoardViewState(),
  );

  const columns: Record<KanbanColumn, JobCardState[]> = {
    pending: [],
    running: [],
    waitingApproval: [],
    done: [],
  };

  for (const card of snapshot.values()) {
    const col = columnForStatus(card.status, showFailed);
    if (col) columns[col].push(card);
  }

  return {
    showFailed,
    setShowFailed: (show) => jobsStore.setShowFailed(show),
    listError,
    columns,
  };
}
