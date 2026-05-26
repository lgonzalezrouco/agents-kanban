import type { EventPublisher } from '../../../src/model/shared/EventPublisher.js';
import type { DomainEvent } from '../../../src/model/shared/DomainEvent.js';

export class FakeEventPublisher implements EventPublisher {
  readonly dispatched: DomainEvent[] = [];

  async dispatch(events: DomainEvent[]): Promise<void> {
    this.dispatched.push(...events);
  }

  get eventTypes(): string[] {
    return this.dispatched.map((e) => e.constructor.name);
  }
}
