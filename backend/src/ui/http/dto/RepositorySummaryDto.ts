import type { RepositorySummary } from '@/model/source/RepositorySummary.js';

export type RepositorySummaryDto = {
  readonly fullName: string;
  readonly owner: string;
  readonly name: string;
  readonly url: string;
  readonly private: boolean;
  readonly pushedAt: string;
};

export function toRepositorySummaryDto(summary: RepositorySummary): RepositorySummaryDto {
  return {
    fullName: summary.fullName,
    owner: summary.owner,
    name: summary.name,
    url: summary.url,
    private: summary.isPrivate,
    pushedAt: summary.pushedAt.toISOString(),
  };
}
