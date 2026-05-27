import type { ValueObject } from '@/model/entity/ValueObject.js';

export abstract class Entity<Id extends ValueObject<Id>> {
  constructor(readonly id: Id) {}

  equals(other: Entity<Id>): boolean {
    return this.id.equals(other.id);
  }
}
