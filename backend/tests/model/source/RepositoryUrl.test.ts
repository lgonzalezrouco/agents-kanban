import { describe, expect, it } from 'vitest';
import { RepositoryUrl } from '../../../src/model/source/RepositoryUrl.js';

describe('RepositoryUrl', () => {
  describe('from()', () => {
    it('constructs from valid owner and repo', () => {
      const r = RepositoryUrl.from('octocat', 'hello-world');
      expect(r.owner).toBe('octocat');
      expect(r.repo).toBe('hello-world');
    });

    it('throws on invalid owner characters', () => {
      expect(() => RepositoryUrl.from('oc to cat', 'repo')).toThrow();
    });

    it('throws on invalid repo characters', () => {
      expect(() => RepositoryUrl.from('octocat', 'repo/bad')).toThrow();
    });
  });

  describe('parse()', () => {
    it('parses owner/repo', () => {
      const r = RepositoryUrl.parse('octocat/hello-world');
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.value.owner).toBe('octocat');
        expect(r.value.repo).toBe('hello-world');
      }
    });

    it('parses https://github.com/owner/repo', () => {
      const r = RepositoryUrl.parse('https://github.com/octocat/hello-world');
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.value.toString()).toBe('octocat/hello-world');
    });

    it('parses .git suffix', () => {
      const r = RepositoryUrl.parse('https://github.com/octocat/hello-world.git');
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.value.toString()).toBe('octocat/hello-world');
    });

    it('returns err for malformed input', () => {
      expect(RepositoryUrl.parse('not-a-repo').ok).toBe(false);
      expect(RepositoryUrl.parse('').ok).toBe(false);
      expect(RepositoryUrl.parse('a/b/c').ok).toBe(false);
    });

    it('returns err rather than throwing', () => {
      expect(() => RepositoryUrl.parse('???')).not.toThrow();
      expect(RepositoryUrl.parse('???').ok).toBe(false);
    });
  });

  it('equals() compares owner and repo', () => {
    const a = RepositoryUrl.from('octocat', 'hello');
    const b = RepositoryUrl.from('octocat', 'hello');
    const c = RepositoryUrl.from('octocat', 'other');
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
