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
import type { ReviewerModel } from '@/model/job/JobDtos.js';
import {
  REVIEWER_MODELS,
  type NewTaskFormFieldsProps,
} from '@/board/components/forms/newTaskFormState.js';

export function NewTaskFormFields({
  form,
  debouncedQuery,
  repositories,
  repoSearchError,
  onRepoQueryChange,
  dispatch,
}: NewTaskFormFieldsProps) {
  return (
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
          onChange={(e) => {
            const query = e.target.value;
            dispatch({ type: 'set_repo_query', query });
            onRepoQueryChange(query);
          }}
          placeholder="Search by owner or name…"
          autoComplete="off"
        />
        {repoSearchError ? <p className="text-sm text-destructive">{repoSearchError}</p> : null}
        <ul className="max-h-40 overflow-y-auto rounded-md border border-border">
          {repositories.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              {debouncedQuery.trim() ? 'No repositories found' : 'Type to search repositories'}
            </li>
          ) : (
            repositories.map((repo) => (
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
            Selected: <span className="font-mono text-foreground">{form.selectedRepository}</span>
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

      {form.submitError ? <p className="text-sm text-destructive">{form.submitError}</p> : null}
    </div>
  );
}
