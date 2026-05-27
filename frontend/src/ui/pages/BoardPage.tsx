import { useCallback, useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
  getJobService,
  jobStreamRegistry,
  jobsStore,
  listJobsService,
} from '@/config/container.js';
import type { JobId } from '@/model/job/JobId.js';
import { NewTaskDialog } from '@/ui/components/forms/NewTaskDialog.js';
import { BoardToolbar } from '@/ui/components/kanban/BoardToolbar.js';
import { KanbanColumnView } from '@/ui/components/kanban/KanbanColumnView.js';
import { hydrateJobs, isUnauthorizedError } from '@/ui/hooks/hydrateJobs.js';
import { useJobActions } from '@/ui/hooks/useJobActions.js';
import { useJobs } from '@/ui/hooks/useJobs.js';

export function BoardPage() {
  const { showFailed, setShowFailed, listError, columns } = useJobs();
  const { approveJob, cancelJob } = useJobActions();
  const [isHydrating, setIsHydrating] = useState(true);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [pendingActions, setPendingActions] = useState<Set<JobId>>(() => new Set());

  const loadJobs = useCallback(async (): Promise<void> => {
    setIsHydrating(true);
    try {
      await hydrateJobs(listJobsService, getJobService, jobsStore, jobStreamRegistry);
      setIsUnauthorized(false);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        setIsUnauthorized(true);
      }
    } finally {
      setIsHydrating(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    jobStreamRegistry.sync();

    const run = async (): Promise<void> => {
      setIsHydrating(true);
      try {
        await hydrateJobs(listJobsService, getJobService, jobsStore, jobStreamRegistry);
        if (!cancelled) setIsUnauthorized(false);
      } catch (err) {
        if (!cancelled && isUnauthorizedError(err)) {
          setIsUnauthorized(true);
        }
      } finally {
        if (!cancelled) setIsHydrating(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
      jobStreamRegistry.dispose();
    };
  }, []);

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
        onNewTask={() => setNewTaskOpen(true)}
      />

      {listError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load jobs</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>{listError}</span>
            <Button type="button" size="sm" variant="outline" onClick={() => void loadJobs()}>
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
          <KanbanColumnView
            title="Pending"
            cards={columns.pending}
            onApprove={(id) => void runAction(id, () => approveJob(id))}
            onCancel={(id) => void runAction(id, () => cancelJob(id))}
            isActionPending={isActionPending}
          />
          <KanbanColumnView
            title="Running"
            cards={columns.running}
            onApprove={(id) => void runAction(id, () => approveJob(id))}
            onCancel={(id) => void runAction(id, () => cancelJob(id))}
            isActionPending={isActionPending}
          />
          <KanbanColumnView
            title="Waiting Approval"
            cards={columns.waitingApproval}
            onApprove={(id) => void runAction(id, () => approveJob(id))}
            onCancel={(id) => void runAction(id, () => cancelJob(id))}
            isActionPending={isActionPending}
          />
          <KanbanColumnView
            title="Done"
            cards={columns.done}
            onApprove={(id) => void runAction(id, () => approveJob(id))}
            onCancel={(id) => void runAction(id, () => cancelJob(id))}
            isActionPending={isActionPending}
          />
        </div>
      )}

      <NewTaskDialog open={newTaskOpen} onOpenChange={setNewTaskOpen} />
    </main>
  );
}
