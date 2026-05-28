import type { JobId } from '@/model/job/JobId.js';
import type { JobCardState } from '@/model/job/JobCardState.js';
import type { JobResponseDto, JobSummaryDto } from '@/model/job/JobDtos.js';
import { parseJobStatus } from '@/model/job/JobStatus.js';
import { patchCardFromSse } from './applySseEvent.js';
import { cardFromDetail, cardFromSummary } from './mapJobResponseToCard.js';

export type JobsSnapshot = ReadonlyMap<JobId, JobCardState>;

export type BoardViewState = {
  snapshot: JobsSnapshot;
  showFailed: boolean;
  listError: string | null;
};

export type JobsStore = {
  subscribe(listener: () => void): () => void;
  getSnapshot(): JobsSnapshot;
  getBoardViewState(): BoardViewState;
  setShowFailed(show: boolean): void;
  getShowFailed(): boolean;
  replaceAllSummaries(summaries: JobSummaryDto[]): void;
  upsertFromSummary(summary: JobSummaryDto): void;
  upsertFromDetail(detail: JobResponseDto): void;
  applySseEvent(jobId: string, eventName: string, data: Record<string, unknown>): void;
  setStreamConnected(jobId: JobId, connected: boolean): void;
  setActionError(jobId: JobId, message: string | null): void;
  setListError(message: string | null): void;
  getListError(): string | null;
};

export function createJobsStore(): JobsStore {
  let showFailed = false;
  let listError: string | null = null;
  const cards = new Map<JobId, JobCardState>();
  const listeners = new Set<() => void>();

  let boardViewState: BoardViewState = {
    snapshot: cards,
    showFailed,
    listError,
  };

  const refreshBoardViewState = (): void => {
    boardViewState = {
      snapshot: cards,
      showFailed,
      listError,
    };
  };

  const emit = (): void => {
    refreshBoardViewState();
    listeners.forEach((l) => l());
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => cards,
    getBoardViewState: () => boardViewState,
    setShowFailed(show) {
      showFailed = show;
      emit();
    },
    getShowFailed: () => showFailed,
    replaceAllSummaries(summaries) {
      const next = new Map<JobId, JobCardState>();
      for (const s of summaries) {
        const id = cardFromSummary(s).id;
        const existing = cards.get(id);
        next.set(
          id,
          existing ? { ...cardFromSummary(s), logTail: existing.logTail } : cardFromSummary(s),
        );
      }
      cards.clear();
      next.forEach((v, k) => cards.set(k, v));
      emit();
    },
    upsertFromSummary(summary) {
      const next = cardFromSummary(summary);
      const prev = cards.get(next.id);
      cards.set(
        next.id,
        prev ? { ...next, logTail: prev.logTail, streamConnected: prev.streamConnected } : next,
      );
      emit();
    },
    upsertFromDetail(detail) {
      const id = cardFromSummary({ ...detail, status: detail.status }).id;
      const prev = cards.get(id);
      cards.set(id, cardFromDetail(detail, prev));
      emit();
    },
    applySseEvent(jobId, eventName, data) {
      const id = jobId as JobId;
      const card = cards.get(id);
      if (!card) return;
      const patched = patchCardFromSse(card, eventName, data);
      const statusRaw = data['status'];
      const withStatus =
        typeof statusRaw === 'string' ? { ...patched, status: parseJobStatus(statusRaw) } : patched;
      cards.set(id, withStatus);
      emit();
    },
    setStreamConnected(jobId, connected) {
      const card = cards.get(jobId);
      if (!card) return;
      cards.set(jobId, { ...card, streamConnected: connected });
      emit();
    },
    setActionError(jobId, message) {
      const card = cards.get(jobId);
      if (!card) return;
      cards.set(jobId, { ...card, actionError: message });
      emit();
    },
    setListError(message) {
      listError = message;
      emit();
    },
    getListError: () => listError,
  };
}
