import { describe, expect, it } from 'vitest';
import { Branch } from '../../../src/model/source/Branch.js';
import { DomainError } from '../../../src/shared/errors.js';

describe('Branch', () => {
  describe('from()', () => {
    it('constructs from a valid branch name', () => {
      expect(Branch.from('feature/foo').value).toBe('feature/foo');
    });

    it('throws on empty name', () => {
      expect(() => Branch.from('')).toThrow(DomainError);
      expect(() => Branch.from('  ')).toThrow(DomainError);
    });

    it('throws on invalid characters', () => {
      expect(() => Branch.from('bad branch')).toThrow(DomainError);
    });
  });

  describe('parse()', () => {
    it('returns ok for valid branch name', () => {
      const result = Branch.parse('feature/foo');
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.value).toBe('feature/foo');
    });

    it('returns err for empty name', () => {
      expect(Branch.parse('').ok).toBe(false);
      expect(Branch.parse('  ').ok).toBe(false);
    });

    it('returns err rather than throwing', () => {
      expect(() => Branch.parse('bad branch')).not.toThrow();
      expect(Branch.parse('bad branch').ok).toBe(false);
    });
  });

  it('equals() compares by value', () => {
    const a = Branch.from('main');
    const b = Branch.from('main');
    const c = Branch.from('develop');
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
