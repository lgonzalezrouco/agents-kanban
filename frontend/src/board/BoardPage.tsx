import { lazy, Suspense, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { JobId } from '@/model/job/JobId.js';
import { BoardToolbar } from '@/board/components/kanban/BoardToolbar.js';
import { KanbanColumnView } from '@/board/components/kanban/KanbanColumnView.js';
import { useBoardHydration } from '@/board/hooks/useBoardHydration.js';
import { useJobActions } from '@/board/hooks/useJobActions.js';
import { useJobs } from '@/board/hooks/useJobs.js';
import { KANBAN_COLUMNS } from '@/board/kanbanColumns.js';

const NewTaskDialog = lazy(() =>
  import('@/board/components/forms/NewTaskDialog.js').then((module) => ({
    default: module.NewTaskDialog,
  })),
);

export function BoardPage() {
  const { showFailed, setShowFailed, listError, columns } = useJobs();
  const { approveJob, cancelJob } = useJobActions();
  const { isHydrating, isUnauthorized, reload } = useBoardHydration();
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskDialogMounted, setNewTaskDialogMounted] = useState(false);
  const [pendingActions, setPendingActions] = useState<Set<JobId>>(() => new Set());

  const runAction = async (id: JobId, action: () => Promise<unknown>): Promise<void> => {
    setPendingActions((prev) => new Set(prev).add(id));
    try {
      await action();
    } finally {
      setPendingActions((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const isActionPending = (id: JobId): boolean => pendingActions.has(id);

  if (isUnauthorized) {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-8 text-center">
        <Alert variant="destructive" className="max-w-md">
          <AlertTitle>Invalid API key</AlertTitle>
          <AlertDescription>
            Check <code className="font-mono text-xs">VITE_DASHBOARD_SECRET</code> matches the
            backend <code className="font-mono text-xs">DASHBOARD_SECRET</code>.
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="flex min-h-svh flex-col gap-4 p-4 lg:p-6">
      <BoardToolbar
        showFailed={showFailed}
        onShowFailedChange={setShowFailed}
        onNewTask={() => {
          setNewTaskDialogMounted(true);
          setNewTaskOpen(true);
        }}
      />

      {listError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load jobs</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>{listError}</span>
            <Button type="button" size="sm" variant="outline" onClick={() => void reload()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {isHydrating && columns.pending.length === 0 && columns.running.length === 0 ? (
        <div className="flex flex-1 items-center justify-center gap-2 text-muted-foreground">
          <Spinner />
          <span>Loading jobs…</span>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-4 gap-4 overflow-x-auto max-lg:snap-x max-lg:snap-mandatory max-lg:pb-2">
          {KANBAN_COLUMNS.map(({ id, title }) => (
            <KanbanColumnView
              key={id}
              title={title}
              cards={columns[id]}
              onApprove={(jobId) => void runAction(jobId, () => approveJob(jobId))}
              onCancel={(jobId) => void runAction(jobId, () => cancelJob(jobId))}
              isActionPending={isActionPending}
            />
          ))}
        </div>
      )}

      {newTaskDialogMounted ? (
        <Suspense fallback={null}>
          <NewTaskDialog open={newTaskOpen} onOpenChange={setNewTaskOpen} />
        </Suspense>
      ) : null}
    </main>
  );
}
