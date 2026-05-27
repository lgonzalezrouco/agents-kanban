import type { EventPublisher } from '@/model/EventPublisher.js';
import type { EventSubscriber, BufferedEvent } from '@/model/EventSubscriber.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';
import type { Logger } from '@/infrastructure/logging/Logger.js';
import { JobCompleted } from '@/model/job/events/JobCompleted.js';
import { JobFailed } from '@/model/job/events/JobFailed.js';
import type { JobProgressed } from '@/model/job/events/JobProgressed.js';

const BUFFER_CAP = 200;
const EVICTION_DELAY_MS = 5 * 60 * 1000;

class RingBuffer {
  private readonly items: BufferedEvent[] = [];

  constructor(private readonly cap: number) {}

  push(item: BufferedEvent): void {
    this.items.push(item);
    if (this.items.length > this.cap) this.items.shift();
  }

  eventsAfter(seq: number): readonly BufferedEvent[] {
    return this.items.filter((e) => e.seq > seq);
  }

  all(): readonly BufferedEvent[] {
    return this.items;
  }

  get oldestSeq(): number {
    return this.items[0]?.seq ?? 0;
  }
}

class Subscriber implements AsyncIterable<BufferedEvent> {
  private readonly queue: BufferedEvent[] = [];
  private resolver: (() => void) | null = null;
  private closed = false;

  push(event: BufferedEvent): void {
    if (this.closed) return;
    this.queue.push(event);
    const r = this.resolver;
    this.resolver = null;
    r?.();
  }

  close(): void {
    this.closed = true;
    const r = this.resolver;
    this.resolver = null;
    r?.();
  }

  [Symbol.asyncIterator](): AsyncIterator<BufferedEvent> {
    return {
      next: async (): Promise<IteratorResult<BufferedEvent>> => {
        while (true) {
          const event = this.queue.shift();
          if (event !== undefined) return { done: false, value: event };
          if (this.closed) return { done: true, value: undefined as never };
          await new Promise<void>((resolve) => {
            this.resolver = resolve;
          });
        }
      },
      return: (): Promise<IteratorResult<BufferedEvent>> => {
        this.close();
        return Promise.resolve({ done: true, value: undefined as never });
      },
    };
  }
}

export class SseEventPublisher implements EventPublisher, EventSubscriber {
  private readonly buffers = new Map<string, RingBuffer>();
  private readonly sequences = new Map<string, number>();
  private readonly subscribers = new Map<string, Set<Subscriber>>();
  private readonly evictionTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private readonly logger?: Logger) {}

  dispatch(jobId: JobId, events: readonly DomainEvent[]): Promise<void> {
    for (const event of events) {
      this.bufferEvent(jobId, event);
    }
    return Promise.resolve();
  }

  publishProgress(jobId: JobId, event: JobProgressed): Promise<void> {
    this.bufferEvent(jobId, event);
    return Promise.resolve();
  }

  private bufferEvent(jobId: JobId, event: DomainEvent): void {
    const key = jobId.toString();
    const seq = (this.sequences.get(key) ?? 0) + 1;
    this.sequences.set(key, seq);

    const buffer = this.buffers.get(key) ?? new RingBuffer(BUFFER_CAP);
    this.buffers.set(key, buffer);
    const buffered: BufferedEvent = { seq, event };
    buffer.push(buffered);

    for (const sub of this.subscribers.get(key) ?? []) {
      sub.push(buffered);
    }

    if (event instanceof JobCompleted || event instanceof JobFailed) {
      this.scheduleEviction(key);
    }
  }

  subscribe(jobId: JobId, lastEventId?: number): AsyncIterable<BufferedEvent> {
    const key = jobId.toString();
    const sub = new Subscriber();

    // Replay buffered events synchronously before registering for live events
    const buffer = this.buffers.get(key);
    if (buffer !== undefined) {
      const toReplay = lastEventId !== undefined ? buffer.eventsAfter(lastEventId) : buffer.all();

      if (lastEventId !== undefined && buffer.oldestSeq > 1 && lastEventId < buffer.oldestSeq) {
        this.logger?.warn(
          { jobId: key, lastEventId, oldestSeq: buffer.oldestSeq },
          'SSE reconnect gap: some events were evicted from buffer',
        );
      }

      for (const event of toReplay) {
        sub.push(event);
      }
    }

    const set = this.subscribers.get(key) ?? new Set<Subscriber>();
    set.add(sub);
    this.subscribers.set(key, set);

    return {
      [Symbol.asyncIterator]: () => {
        const iter = sub[Symbol.asyncIterator]();
        return {
          next: () => iter.next(),
          return: () => {
            sub.close();
            set.delete(sub);
            return Promise.resolve({ done: true as const, value: undefined as never });
          },
        };
      },
    };
  }

  closeAll(): void {
    for (const subs of this.subscribers.values()) {
      for (const sub of subs) sub.close();
    }
    this.subscribers.clear();
    for (const timer of this.evictionTimers.values()) clearTimeout(timer);
    this.evictionTimers.clear();
    this.buffers.clear();
    this.sequences.clear();
  }

  private scheduleEviction(key: string): void {
    const existing = this.evictionTimers.get(key);
    if (existing !== undefined) clearTimeout(existing);
    const timer = setTimeout(() => {
      for (const sub of this.subscribers.get(key) ?? []) {
        sub.close();
      }
      this.subscribers.delete(key);
      this.buffers.delete(key);
      this.sequences.delete(key);
      this.evictionTimers.delete(key);
    }, EVICTION_DELAY_MS).unref();
    this.evictionTimers.set(key, timer);
  }
}
