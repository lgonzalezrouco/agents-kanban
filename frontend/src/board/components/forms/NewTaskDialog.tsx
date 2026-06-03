import { useReducer } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { NewTaskFormFields } from '@/board/components/forms/NewTaskFormFields.js';
import {
  initialNewTaskFormState,
  newTaskFormReducer,
} from '@/board/components/forms/newTaskFormState.js';
import { useJobActions } from '@/board/hooks/useJobActions.js';
import { useRepositorySearch } from '@/board/hooks/useRepositorySearch.js';
import { buildDefaultPipeline } from '@/model/pipeline/buildDefaultPipeline.js';

type NewTaskDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function NewTaskDialog({ open, onOpenChange }: NewTaskDialogProps) {
  const { createJob } = useJobActions();
  const [form, dispatch] = useReducer(newTaskFormReducer, initialNewTaskFormState);
  const { debouncedQuery, repositories, repoSearchError, scheduleSearch, clearSearch } =
    useRepositorySearch();

  const handleOpenChange = (next: boolean): void => {
    if (!next) {
      dispatch({ type: 'reset' });
      clearSearch();
    } else {
      scheduleSearch('');
    }
    onOpenChange(next);
  };

  const handleSubmit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    const trimmedTask = form.task.trim();
    if (!trimmedTask || !form.selectedRepository) {
      dispatch({ type: 'set_submit_error', error: 'Task and repository are required.' });
      return;
    }
    dispatch({ type: 'set_submit_error', error: null });
    dispatch({ type: 'set_is_submitting', isSubmitting: true });
    try {
      await createJob({
        task: trimmedTask,
        repository: form.selectedRepository,
        pipeline: buildDefaultPipeline(),
      });
      handleOpenChange(false);
    } catch (err) {
      dispatch({
        type: 'set_submit_error',
        error: err instanceof Error ? err.message : 'Failed to create job',
      });
    } finally {
      dispatch({ type: 'set_is_submitting', isSubmitting: false });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={(e) => void handleSubmit(e)}>
          <DialogHeader>
            <DialogTitle>New task</DialogTitle>
            <DialogDescription>
              Launch a Cursor agent on a repository. The default workflow plans the work, pauses for
              your plan review, then implements.
            </DialogDescription>
          </DialogHeader>

          <NewTaskFormFields
            form={form}
            debouncedQuery={debouncedQuery}
            repositories={repositories}
            repoSearchError={repoSearchError}
            onRepoQueryChange={scheduleSearch}
            dispatch={dispatch}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.isSubmitting}>
              {form.isSubmitting ? 'Creating…' : 'Create task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
