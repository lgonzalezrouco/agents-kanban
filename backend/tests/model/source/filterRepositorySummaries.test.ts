import { describe, expect, it } from 'vitest';
import { filterRepositorySummaries } from '@/model/source/filterRepositorySummaries.js';
import { RepositorySummary } from '@/model/source/RepositorySummary.js';

const pushedAt = new Date('2026-05-20T12:00:00.000Z');

const helloWorld = RepositorySummary.from(
  'octocat/Hello-World',
  'octocat',
  'Hello-World',
  'https://github.com/octocat/Hello-World',
  false,
  pushedAt,
);

const agentsKanban = RepositorySummary.from(
  'octocat/agents-kanban',
  'octocat',
  'agents-kanban',
  'https://github.com/octocat/agents-kanban',
  true,
  pushedAt,
);

describe('filterRepositorySummaries', () => {
  it('returns all repos when query is missing or blank', () => {
    const repos = [helloWorld, agentsKanban];
    expect(filterRepositorySummaries(repos)).toEqual(repos);
    expect(filterRepositorySummaries(repos, '')).toEqual(repos);
    expect(filterRepositorySummaries(repos, '   ')).toEqual(repos);
  });

  it('filters by fullName or name case-insensitively', () => {
    const repos = [helloWorld, agentsKanban];
    expect(filterRepositorySummaries(repos, 'agents')).toEqual([agentsKanban]);
    expect(filterRepositorySummaries(repos, 'HELLO')).toEqual([helloWorld]);
  });
});
