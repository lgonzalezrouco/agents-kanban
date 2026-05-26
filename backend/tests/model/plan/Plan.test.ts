import { describe, expect, it } from 'vitest';
import { Plan } from '../../../src/model/plan/Plan.js';
import { DomainError } from '../../../src/shared/errors.js';

describe('Plan', () => {
  it('constructs with valid markdown', () => {
    const p = new Plan('# Plan\n\nStep 1', new Date());
    expect(p.markdown).toBe('# Plan\n\nStep 1');
  });

  it('throws on empty markdown', () => {
    expect(() => new Plan('', new Date())).toThrow(DomainError);
    expect(() => new Plan('   ', new Date())).toThrow(DomainError);
  });

  it('equals() compares markdown and timestamp', () => {
    const d = new Date('2026-01-01');
    const a = new Plan('# A', d);
    const b = new Plan('# A', d);
    const c = new Plan('# B', d);
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
