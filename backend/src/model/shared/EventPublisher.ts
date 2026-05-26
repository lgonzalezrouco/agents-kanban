import type { DomainEvent } from './DomainEvent.js';

export interface EventPublisher {
  dispatch(events: DomainEvent[]): Promise<void>;
}
