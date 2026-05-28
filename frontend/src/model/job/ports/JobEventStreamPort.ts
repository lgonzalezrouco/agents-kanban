import type { JobId } from '../JobId.js';

export type SseJobEvent = {
  id: string;
  event: string;
  data: Record<string, unknown>;
};

export type JobEventStreamPort = {
  connect(
    jobId: JobId,
    lastEventId: string | undefined,
    handlers: {
      onEvent: (event: SseJobEvent) => void;
      onDisconnect: () => void;
      onUnauthorized: () => void;
    },
  ): () => void;
};
