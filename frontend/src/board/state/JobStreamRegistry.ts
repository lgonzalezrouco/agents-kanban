import type { JobsApiPort } from '@/model/job/ports/JobsApiPort.js';
import type { JobEventStreamPort } from '@/model/job/ports/JobEventStreamPort.js';
import type { JobId } from '@/model/job/JobId.js';
import type { JobStatus } from '@/model/job/JobStatus.js';
import type { JobsStore } from './jobsStore.js';

const REFRESH_DETAIL_EVENTS = new Set([
  'PlanProduced',
  'HumanApprovalRequested',
  'PullRequestOpened',
  'ReviewCompleted',
  'JobCompleted',
  'JobFailed',
]);

function shouldStream(status: JobStatus): boolean {
  return status === 'Pending' || status === 'Running' || status === 'Reviewing';
}

type ActiveStream = {
  disconnect: () => void;
  lastEventId: string;
};

export class JobStreamRegistry {
  private readonly active = new Map<JobId, ActiveStream>();
  private readonly store: JobsStore;
  private readonly stream: JobEventStreamPort;
  private readonly jobsApi: JobsApiPort;

  constructor(store: JobsStore, stream: JobEventStreamPort, jobsApi: JobsApiPort) {
    this.store = store;
    this.stream = stream;
    this.jobsApi = jobsApi;
  }

  sync(): void {
    const snapshot = this.store.getSnapshot();
    for (const [id, card] of snapshot) {
      if (shouldStream(card.status) && !this.active.has(id)) {
        this.open(id);
      }
      if (!shouldStream(card.status) && this.active.has(id)) {
        this.close(id);
      }
    }
    for (const id of [...this.active.keys()]) {
      if (!snapshot.has(id)) this.close(id);
    }
  }

  private open(id: JobId): void {
    const prev = this.active.get(id);
    const lastEventId = prev?.lastEventId;
    const disconnect = this.stream.connect(id, lastEventId, {
      onEvent: (event) => {
        this.store.applySseEvent(id, event.event, event.data);
        const entry = this.active.get(id);
        if (entry && event.id) entry.lastEventId = event.id;
        this.store.setStreamConnected(id, true);
        if (REFRESH_DETAIL_EVENTS.has(event.event)) {
          void this.refreshJobDetail(id);
        } else {
          this.sync();
        }
      },
      onDisconnect: () => {
        this.store.setStreamConnected(id, false);
      },
      onUnauthorized: () => {
        this.store.setActionError(id, 'Stream unauthorized — check API key');
        this.close(id);
      },
    });
    this.active.set(id, { disconnect, lastEventId: lastEventId ?? '' });
    this.store.setStreamConnected(id, true);
  }

  private close(id: JobId): void {
    const entry = this.active.get(id);
    entry?.disconnect();
    this.active.delete(id);
    this.store.setStreamConnected(id, false);
  }

  dispose(): void {
    for (const id of [...this.active.keys()]) {
      this.close(id);
    }
  }

  private async refreshJobDetail(id: JobId): Promise<void> {
    try {
      const detail = await this.jobsApi.getJob(id);
      this.store.upsertFromDetail(detail);
    } catch {
      // Keep SSE-patched card when detail refresh fails.
    }
    this.sync();
  }
}
