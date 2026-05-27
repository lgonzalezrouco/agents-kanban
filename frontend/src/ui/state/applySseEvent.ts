import type { JobCardState, JobStage } from '@/model/job/JobCardState.js';
import { appendLogLine } from './mapJobResponseToCard.js';

function stageFromPhase(phase: string): JobStage {
  if (phase === 'plan') return 'Plan';
  return 'Implement';
}

function formatProgressLine(kind: string, text: string): string {
  const prefix = kind === 'assistant' ? '' : `[${kind}] `;
  return `${prefix}${text}`;
}

function readStringField(data: Record<string, unknown>, key: string, fallback: string): string {
  const value = data[key];
  return typeof value === 'string' ? value : fallback;
}

export function patchCardFromSse(
  card: JobCardState,
  eventName: string,
  data: Record<string, unknown>,
): JobCardState {
  switch (eventName) {
    case 'JobProgressed': {
      const phase = readStringField(data, 'phase', '');
      const kind = readStringField(data, 'kind', 'status');
      const text = readStringField(data, 'text', '');
      return {
        ...card,
        stage: stageFromPhase(phase),
        logTail: appendLogLine(card.logTail, formatProgressLine(kind, text)),
      };
    }
    case 'PlanProduced': {
      const plan = data['plan'] as JobCardState['plan'];
      return { ...card, plan, stage: 'Plan' };
    }
    case 'PullRequestOpened': {
      const pullRequest = data['pullRequest'] as JobCardState['pullRequest'];
      return { ...card, pullRequest };
    }
    case 'ReviewCompleted': {
      const review = data['review'] as JobCardState['review'];
      return { ...card, review, stage: 'Review' };
    }
    case 'ReviewFailed': {
      const error = data['error'] as { message: string };
      return {
        ...card,
        reviewFailedBanner: error.message,
        stage: 'Review',
      };
    }
    case 'JobFailed': {
      const error = data['error'] as JobCardState['error'];
      return { ...card, error, status: 'Failed' };
    }
    case 'JobCompleted':
      return { ...card, status: 'Done' };
    case 'HumanApprovalRequested':
      return { ...card, status: 'WaitingApproval', stage: 'Plan' };
    case 'JobApproved':
      return { ...card, status: 'Running', stage: 'Implement' };
    default:
      return card;
  }
}
