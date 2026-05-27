import { ValueObject } from '@/model/entity/ValueObject.js';

export class RepositorySummary extends ValueObject<RepositorySummary> {
  private constructor(
    readonly fullName: string,
    readonly owner: string,
    readonly name: string,
    readonly url: string,
    readonly isPrivate: boolean,
    readonly pushedAt: Date,
  ) {
    super();
  }

  static from(
    fullName: string,
    owner: string,
    name: string,
    url: string,
    isPrivate: boolean,
    pushedAt: Date,
  ): RepositorySummary {
    return new RepositorySummary(fullName, owner, name, url, isPrivate, pushedAt);
  }

  equals(other: RepositorySummary): boolean {
    return this.fullName === other.fullName;
  }
}
