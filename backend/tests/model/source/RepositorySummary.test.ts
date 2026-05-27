import { describe, expect, it } from 'vitest';
import { RepositorySummary } from '@/model/source/RepositorySummary.js';

describe('RepositorySummary', () => {
  const pushedAt = new Date('2026-05-20T12:00:00.000Z');

  it('exposes fields from factory', () => {
    const summary = RepositorySummary.from(
      'octocat/Hello-World',
      'octocat',
      'Hello-World',
      'https://github.com/octocat/Hello-World',
      false,
      pushedAt,
    );

    expect(summary.fullName).toBe('octocat/Hello-World');
    expect(summary.owner).toBe('octocat');
    expect(summary.name).toBe('Hello-World');
    expect(summary.url).toBe('https://github.com/octocat/Hello-World');
    expect(summary.isPrivate).toBe(false);
    expect(summary.pushedAt).toEqual(pushedAt);
  });

  it('equals by fullName', () => {
    const a = RepositorySummary.from('o/r', 'o', 'r', 'https://github.com/o/r', true, pushedAt);
    const b = RepositorySummary.from('o/r', 'o', 'r', 'https://github.com/o/r', false, pushedAt);
    const c = RepositorySummary.from(
      'o/other',
      'o',
      'other',
      'https://github.com/o/other',
      true,
      pushedAt,
    );

    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
