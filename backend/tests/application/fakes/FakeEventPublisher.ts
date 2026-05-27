import type { EventPublisher } from '@/model/EventPublisher.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';

export class FakeEventPublisher implements EventPublisher {
  readonly dispatched: DomainEvent[] = [];

  async dispatch(_jobId: JobId, events: readonly DomainEvent[]): Promise<void> {
    this.dispatched.push(...events);
  }

  get eventTypes(): string[] {
    return this.dispatched.map((e) => e.constructor.name);
  }
}
