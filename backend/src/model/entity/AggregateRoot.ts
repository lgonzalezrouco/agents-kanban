import { Entity } from '@/model/entity/Entity.js';
import type { ValueObject } from '@/model/entity/ValueObject.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';

export abstract class AggregateRoot<Id extends ValueObject<Id>> extends Entity<Id> {
  private readonly _events: DomainEvent[] = [];

  protected record(event: DomainEvent): void {
    this._events.push(event);
  }

  peekEvents(): readonly DomainEvent[] {
    return [...this._events];
  }

  // Draining read — returns a snapshot and clears the queue in one step.
  pullEvents(): DomainEvent[] {
    return this._events.splice(0);
  }

  clearEvents(): void {
    this._events.length = 0;
  }
}
