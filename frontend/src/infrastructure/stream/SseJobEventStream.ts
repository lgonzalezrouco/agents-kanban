import { fetchEventSource } from '@microsoft/fetch-event-source';
import type { JobEventStreamPort, SseJobEvent } from '@/model/job/ports/JobEventStreamPort.js';

const MIN_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;

export function createSseJobEventStream(baseUrl: string, apiKey: string): JobEventStreamPort {
  const base = baseUrl.replace(/\/$/, '');

  return {
    connect(jobId, lastEventId, handlers) {
      let aborted = false;
      let backoff = MIN_BACKOFF_MS;
      let retryTimer: ReturnType<typeof setTimeout> | undefined;

      const scheduleReconnect = (): void => {
        if (aborted) return;
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
          backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
          run();
        }, backoff);
      };

      const run = (): void => {
        if (aborted) return;
        void fetchEventSource(`${base}/jobs/${jobId}/stream`, {
          headers: {
            'X-Api-Key': apiKey,
            ...(lastEventId ? { 'Last-Event-ID': lastEventId } : {}),
          },
          onopen: (res) => {
            if (res.status === 401) {
              handlers.onUnauthorized();
              aborted = true;
              return Promise.resolve();
            }
            if (!res.ok) {
              return Promise.reject(new Error(`SSE failed: ${res.status}`));
            }
            backoff = MIN_BACKOFF_MS;
            return Promise.resolve();
          },
          onmessage: (msg) => {
            if (!msg.data || msg.event === 'heartbeat') return;
            const frame: SseJobEvent = {
              id: msg.id ?? '',
              event: msg.event,
              data: JSON.parse(msg.data) as Record<string, unknown>,
            };
            handlers.onEvent(frame);
          },
          onclose: () => {
            if (aborted) return;
            handlers.onDisconnect();
            scheduleReconnect();
          },
          onerror: () => {
            if (aborted) return;
            handlers.onDisconnect();
            scheduleReconnect();
            throw new Error('sse retry');
          },
        });
      };

      run();

      return () => {
        aborted = true;
        clearTimeout(retryTimer);
      };
    },
  };
}
