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
  const snapshot = useSyncExternalStore(
    (listener) => jobsStore.subscribe(listener),
    () => jobsStore.getSnapshot(),
    () => jobsStore.getSnapshot(),
  );
  const showFailed = useSyncExternalStore(
    (listener) => jobsStore.subscribe(listener),
    () => jobsStore.getShowFailed(),
    () => jobsStore.getShowFailed(),
  );
  const listError = useSyncExternalStore(
    (listener) => jobsStore.subscribe(listener),
    () => jobsStore.getListError(),
    () => jobsStore.getListError(),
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
