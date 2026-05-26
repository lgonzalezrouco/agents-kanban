import { describe, expect, it } from 'vitest';
import { PullRequest } from '../../../src/model/source/PullRequest.js';
import { Branch } from '../../../src/model/source/Branch.js';
import { DomainError } from '../../../src/shared/errors.js';

function branch(name = 'feature/foo'): Branch {
  return Branch.from(name);
}

describe('PullRequest', () => {
  it('from() constructs with valid data', () => {
    const pr = PullRequest.from(1, 'https://github.com/owner/repo/pull/1', branch());
    expect(pr.number).toBe(1);
  });

  it('from() throws on non-positive PR number', () => {
    expect(() => PullRequest.from(0, 'https://example.com', branch())).toThrow(DomainError);
    expect(() => PullRequest.from(-1, 'https://example.com', branch())).toThrow(DomainError);
  });

  it('from() throws on empty url', () => {
    expect(() => PullRequest.from(1, '', branch())).toThrow(DomainError);
    expect(() => PullRequest.from(1, '  ', branch())).toThrow(DomainError);
  });

  describe('parse()', () => {
    it('returns ok for valid input', () => {
      const result = PullRequest.parse({
        number: 1,
        url: 'https://github.com/owner/repo/pull/1',
        branch: 'feature/foo',
      });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.number).toBe(1);
        expect(result.value.branch.toString()).toBe('feature/foo');
      }
    });

    it('returns err for invalid PR number', () => {
      expect(
        PullRequest.parse({ number: 0, url: 'https://example.com', branch: 'main' }).ok,
      ).toBe(false);
    });

    it('returns err for invalid branch', () => {
      expect(
        PullRequest.parse({ number: 1, url: 'https://example.com', branch: '' }).ok,
      ).toBe(false);
    });
  });

  it('equals() compares number, url, and branch', () => {
    const a = PullRequest.from(1, 'https://github.com/owner/repo/pull/1', branch('feature/a'));
    const b = PullRequest.from(1, 'https://github.com/owner/repo/pull/1', branch('feature/a'));
    const c = PullRequest.from(1, 'https://github.com/owner/repo/pull/1', branch('feature/b'));
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
