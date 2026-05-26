import { describe, expect, it } from 'vitest';
import { JobId } from '../../../src/model/job/JobId.js';
import { DomainError } from '../../../src/shared/errors.js';

describe('JobId', () => {
  it('generate() returns a valid UUID', () => {
    const id = JobId.generate();
    expect(id.value).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it('from() accepts a valid UUID', () => {
    const uuid = '550e8400-e29b-41d4-a716-446655440000';
    expect(JobId.from(uuid).value).toBe(uuid);
  });

  it('from() throws on invalid input', () => {
    expect(() => JobId.from('not-a-uuid')).toThrow(DomainError);
    expect(() => JobId.from('')).toThrow(DomainError);
  });

  describe('parse()', () => {
    it('returns ok for valid UUID', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const result = JobId.parse(uuid);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.value).toBe(uuid);
    });

    it('returns err for invalid input', () => {
      expect(JobId.parse('not-a-uuid').ok).toBe(false);
      expect(JobId.parse('').ok).toBe(false);
    });

    it('returns err rather than throwing', () => {
      expect(() => JobId.parse('bad')).not.toThrow();
      expect(JobId.parse('bad').ok).toBe(false);
    });
  });

  it('equals() compares by value', () => {
    const uuid = '550e8400-e29b-41d4-a716-446655440000';
    expect(JobId.from(uuid).equals(JobId.from(uuid))).toBe(true);
    expect(JobId.generate().equals(JobId.generate())).toBe(false);
  });

  it('toString() returns the UUID string', () => {
    const uuid = '550e8400-e29b-41d4-a716-446655440000';
    expect(JobId.from(uuid).toString()).toBe(uuid);
  });
});
