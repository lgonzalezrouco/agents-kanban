import type { DomainEvent } from '@/model/shared/DomainEvent.js';

export interface EventPublisher {
  dispatch(events: DomainEvent[]): Promise<void>;
}
