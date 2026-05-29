import type { Dispatch } from 'react';
import type { ReviewerModel } from '@/model/job/JobDtos.js';
import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

export const REVIEWER_MODELS: ReviewerModel[] = ['opus-4.7', 'sonnet-4.6', 'haiku-4.5'];

export type NewTaskFormState = {
  task: string;
  repoQuery: string;
  selectedRepository: string | null;
  humanGate: boolean;
  runReviewer: boolean;
  reviewerModel: ReviewerModel;
  submitError: string | null;
  isSubmitting: boolean;
};

export const initialNewTaskFormState: NewTaskFormState = {
  task: '',
  repoQuery: '',
  selectedRepository: null,
  humanGate: true,
  runReviewer: false,
  reviewerModel: 'opus-4.7',
  submitError: null,
  isSubmitting: false,
};

export type NewTaskFormAction =
  | { type: 'reset' }
  | { type: 'set_task'; task: string }
  | { type: 'set_repo_query'; query: string }
  | { type: 'set_selected_repository'; repository: string | null }
  | { type: 'set_human_gate'; enabled: boolean }
  | { type: 'set_run_reviewer'; enabled: boolean }
  | { type: 'set_reviewer_model'; model: ReviewerModel }
  | { type: 'set_submit_error'; error: string | null }
  | { type: 'set_is_submitting'; isSubmitting: boolean };

export function newTaskFormReducer(
  state: NewTaskFormState,
  action: NewTaskFormAction,
): NewTaskFormState {
  switch (action.type) {
    case 'reset':
      return initialNewTaskFormState;
    case 'set_task':
      return { ...state, task: action.task };
    case 'set_repo_query':
      return { ...state, repoQuery: action.query, selectedRepository: null };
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

export type NewTaskFormFieldsProps = {
  form: NewTaskFormState;
  debouncedQuery: string;
  repositories: RepositorySummary[];
  repoSearchError: string | null;
  onRepoQueryChange: (query: string) => void;
  dispatch: Dispatch<NewTaskFormAction>;
};
