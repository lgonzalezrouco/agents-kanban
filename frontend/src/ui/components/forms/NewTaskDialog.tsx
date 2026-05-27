import { useEffect, useState } from 'react';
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

export function NewTaskDialog({ open, onOpenChange }: NewTaskDialogProps) {
  const { createJob } = useJobActions();
  const [task, setTask] = useState('');
  const [repoQuery, setRepoQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [repositories, setRepositories] = useState<RepositorySummary[]>([]);
  const [repoSearchError, setRepoSearchError] = useState<string | null>(null);
  const [selectedRepository, setSelectedRepository] = useState<string | null>(null);
  const [humanGate, setHumanGate] = useState(true);
  const [runReviewer, setRunReviewer] = useState(false);
  const [reviewerModel, setReviewerModel] = useState<ReviewerModel>('opus-4.7');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setDebouncedQuery(repoQuery), 300);
    return () => clearTimeout(timer);
  }, [open, repoQuery]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      setRepoSearchError(null);
      try {
        const results = await listRepositoriesService.execute(debouncedQuery);
        if (!cancelled) setRepositories(results);
      } catch (err) {
        if (!cancelled) {
          setRepositories([]);
          setRepoSearchError(err instanceof Error ? err.message : 'Repository search failed');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, debouncedQuery]);

  const resetForm = (): void => {
    setTask('');
    setRepoQuery('');
    setDebouncedQuery('');
    setRepositories([]);
    setRepoSearchError(null);
    setSelectedRepository(null);
    setHumanGate(true);
    setRunReviewer(false);
    setReviewerModel('opus-4.7');
    setSubmitError(null);
  };

  const handleOpenChange = (next: boolean): void => {
    if (!next) resetForm();
    onOpenChange(next);
  };

  const handleSubmit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    const trimmedTask = task.trim();
    if (!trimmedTask || !selectedRepository) {
      setSubmitError('Task and repository are required.');
      return;
    }
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      await createJob({
        task: trimmedTask,
        repository: selectedRepository,
        options: {
          humanGate,
          reviewer: runReviewer ? { model: reviewerModel } : null,
        },
      });
      handleOpenChange(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create job');
    } finally {
      setIsSubmitting(false);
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
                value={task}
                onChange={(e) => setTask(e.target.value)}
                placeholder="Describe what the agent should do…"
                rows={4}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="new-task-repo-search">Repository</Label>
              <Input
                id="new-task-repo-search"
                value={repoQuery}
                onChange={(e) => {
                  setRepoQuery(e.target.value);
                  setSelectedRepository(null);
                }}
                placeholder="Search by owner or name…"
                autoComplete="off"
              />
              {repoSearchError ? (
                <p className="text-sm text-destructive">{repoSearchError}</p>
              ) : null}
              <ul className="max-h-40 overflow-y-auto rounded-md border border-border">
                {repositories.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-muted-foreground">
                    {debouncedQuery.trim()
                      ? 'No repositories found'
                      : 'Type to search repositories'}
                  </li>
                ) : (
                  repositories.map((repo) => (
                    <li key={repo.fullName}>
                      <button
                        type="button"
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted ${
                          selectedRepository === repo.fullName ? 'bg-muted font-medium' : ''
                        }`}
                        onClick={() => setSelectedRepository(repo.fullName)}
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
              {selectedRepository ? (
                <p className="text-sm text-muted-foreground">
                  Selected: <span className="font-mono text-foreground">{selectedRepository}</span>
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="new-task-human-gate" className="flex-1">
                Pause for plan review
              </Label>
              <Switch id="new-task-human-gate" checked={humanGate} onCheckedChange={setHumanGate} />
            </div>

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="new-task-reviewer" className="flex-1">
                Run reviewer
              </Label>
              <Switch
                id="new-task-reviewer"
                checked={runReviewer}
                onCheckedChange={setRunReviewer}
              />
            </div>

            {runReviewer ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="new-task-reviewer-model">Reviewer model</Label>
                <Select
                  value={reviewerModel}
                  onValueChange={(value) => setReviewerModel(value as ReviewerModel)}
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

            {submitError ? <p className="text-sm text-destructive">{submitError}</p> : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
