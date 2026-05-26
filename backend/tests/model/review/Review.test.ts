import { describe, expect, it } from 'vitest';
import { Review } from '../../../src/model/review/Review.js';
import { DomainError } from '../../../src/shared/errors.js';

describe('Review', () => {
  it('constructs with valid markdown', () => {
    const r = new Review('LGTM', 'opus-4.7', new Date());
    expect(r.markdown).toBe('LGTM');
    expect(r.model).toBe('opus-4.7');
  });

  it('throws on empty markdown', () => {
    expect(() => new Review('', 'opus-4.7', new Date())).toThrow(DomainError);
    expect(() => new Review('  ', 'sonnet-4.6', new Date())).toThrow(DomainError);
  });

  it('equals() compares markdown, model, and completedAt', () => {
    const at = new Date('2026-01-01T00:00:00Z');
    const a = new Review('LGTM', 'opus-4.7', at);
    const b = new Review('LGTM', 'opus-4.7', new Date(at.getTime()));
    const c = new Review('Needs work', 'opus-4.7', at);
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
