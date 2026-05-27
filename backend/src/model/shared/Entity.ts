import type { DomainEvent } from '@/model/shared/DomainEvent.js';

export abstract class Entity<TId extends { equals(other: TId): boolean }> {
  private readonly _events: DomainEvent[] = [];

  constructor(readonly id: TId) {}

  protected record(event: DomainEvent): void {
    this._events.push(event);
  }

  pullEvents(): DomainEvent[] {
    return this._events.splice(0);
  }

  peekEvents(): DomainEvent[] {
    return [...this._events];
  }

  clearEvents(): void {
    this._events.splice(0);
  }

  equals(other: Entity<TId>): boolean {
    return this.id.equals(other.id);
  }
}
