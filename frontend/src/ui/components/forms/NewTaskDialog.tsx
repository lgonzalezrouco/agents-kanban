import { useEffect, useReducer } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { listRepositoriesService } from '@/config/container.js';
import type { ReviewerModel } from '@/model/job/JobDtos.js';
import type { RepositorySummary } from '@/model/source/RepositorySummary.js';
import { useJobActions } from '@/ui/hooks/useJobActions.js';

const REVIEWER_MODELS: ReviewerModel[] = ['opus-4.7', 'sonnet-4.6', 'haiku-4.5'];

type NewTaskDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type FormState = {
  task: string;
  repoQuery: string;
  debouncedQuery: string;
  repositories: RepositorySummary[];
  repoSearchError: string | null;
  selectedRepository: string | null;
  humanGate: boolean;
  runReviewer: boolean;
  reviewerModel: ReviewerModel;
  submitError: string | null;
  isSubmitting: boolean;
};

const initialFormState: FormState = {
  task: '',
  repoQuery: '',
  debouncedQuery: '',
  repositories: [],
  repoSearchError: null,
  selectedRepository: null,
  humanGate: true,
  runReviewer: false,
  reviewerModel: 'opus-4.7',
  submitError: null,
  isSubmitting: false,
};

type FormAction =
  | { type: 'reset' }
  | { type: 'set_task'; task: string }
  | { type: 'set_repo_query'; query: string }
  | { type: 'set_debounced_query'; query: string }
  | { type: 'set_repositories'; repositories: RepositorySummary[] }
  | { type: 'set_repo_search_error'; error: string | null }
  | { type: 'set_selected_repository'; repository: string | null }
  | { type: 'set_human_gate'; enabled: boolean }
  | { type: 'set_run_reviewer'; enabled: boolean }
  | { type: 'set_reviewer_model'; model: ReviewerModel }
  | { type: 'set_submit_error'; error: string | null }
  | { type: 'set_is_submitting'; isSubmitting: boolean };

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'reset':
      return initialFormState;
    case 'set_task':
      return { ...state, task: action.task };
    case 'set_repo_query':
      return { ...state, repoQuery: action.query, selectedRepository: null };
    case 'set_debounced_query':
      return { ...state, debouncedQuery: action.query };
    case 'set_repositories':
      return { ...state, repositories: action.repositories };
    case 'set_repo_search_error':
      return { ...state, repoSearchError: action.error };
    case 'set_selected_repository':
      return { ...state, selectedRepository: action.repository };
    case 'set_human_gate':
      return { ...state, humanGate: action.enabled };
    case 'set_run_reviewer':
      return { ...state, runReviewer: action.enabled };
    case 'set_reviewer_model':
      return { ...state, reviewerModel: action.model };
    case 'set_submit_error':
      return { ...state, submitError: action.error };
    case 'set_is_submitting':
      return { ...state, isSubmitting: action.isSubmitting };
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

export function NewTaskDialog({ open, onOpenChange }: NewTaskDialogProps) {
  const { createJob } = useJobActions();
  const [form, dispatch] = useReducer(formReducer, initialFormState);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(
      () => dispatch({ type: 'set_debounced_query', query: form.repoQuery }),
      300,
    );
    return () => clearTimeout(timer);
  }, [open, form.repoQuery]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      dispatch({ type: 'set_repo_search_error', error: null });
      try {
        const results = await listRepositoriesService.execute(form.debouncedQuery);
        if (!cancelled) dispatch({ type: 'set_repositories', repositories: results });
      } catch (err) {
        if (!cancelled) {
          dispatch({ type: 'set_repositories', repositories: [] });
          dispatch({
            type: 'set_repo_search_error',
            error: err instanceof Error ? err.message : 'Repository search failed',
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, form.debouncedQuery]);

  const handleOpenChange = (next: boolean): void => {
    if (!next) dispatch({ type: 'reset' });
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
        options: {
          humanGate: form.humanGate,
          reviewer: form.runReviewer ? { model: form.reviewerModel } : null,
        },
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
              Launch a Cursor agent on a repository with optional plan review and reviewer.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-task-description">Task</Label>
              <Textarea
                id="new-task-description"
                value={form.task}
                onChange={(e) => dispatch({ type: 'set_task', task: e.target.value })}
                placeholder="Describe what the agent should do…"
                rows={4}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="new-task-repo-search">Repository</Label>
              <Input
                id="new-task-repo-search"
                value={form.repoQuery}
                onChange={(e) => dispatch({ type: 'set_repo_query', query: e.target.value })}
                placeholder="Search by owner or name…"
                autoComplete="off"
              />
              {form.repoSearchError ? (
                <p className="text-sm text-destructive">{form.repoSearchError}</p>
              ) : null}
              <ul className="max-h-40 overflow-y-auto rounded-md border border-border">
                {form.repositories.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-muted-foreground">
                    {form.debouncedQuery.trim()
                      ? 'No repositories found'
                      : 'Type to search repositories'}
                  </li>
                ) : (
                  form.repositories.map((repo) => (
                    <li key={repo.fullName}>
                      <button
                        type="button"
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted ${
                          form.selectedRepository === repo.fullName ? 'bg-muted font-medium' : ''
                        }`}
                        onClick={() =>
                          dispatch({
                            type: 'set_selected_repository',
                            repository: repo.fullName,
                          })
                        }
                      >
                        <span className="font-mono">{repo.fullName}</span>
                        {repo.private ? (
                          <span className="text-xs text-muted-foreground">private</span>
                        ) : null}
                      </button>
                    </li>
                  ))
                )}
              </ul>
              {form.selectedRepository ? (
                <p className="text-sm text-muted-foreground">
                  Selected:{' '}
                  <span className="font-mono text-foreground">{form.selectedRepository}</span>
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="new-task-human-gate" className="flex-1">
                Pause for plan review
              </Label>
              <Switch
                id="new-task-human-gate"
                checked={form.humanGate}
                onCheckedChange={(enabled) => dispatch({ type: 'set_human_gate', enabled })}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="new-task-reviewer" className="flex-1">
                Run reviewer
              </Label>
              <Switch
                id="new-task-reviewer"
                checked={form.runReviewer}
                onCheckedChange={(enabled) => dispatch({ type: 'set_run_reviewer', enabled })}
              />
            </div>

            {form.runReviewer ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="new-task-reviewer-model">Reviewer model</Label>
                <Select
                  value={form.reviewerModel}
                  onValueChange={(value) =>
                    dispatch({ type: 'set_reviewer_model', model: value as ReviewerModel })
                  }
                >
                  <SelectTrigger id="new-task-reviewer-model" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REVIEWER_MODELS.map((model) => (
                      <SelectItem key={model} value={model}>
                        {model}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {form.submitError ? (
              <p className="text-sm text-destructive">{form.submitError}</p>
            ) : null}
          </div>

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
