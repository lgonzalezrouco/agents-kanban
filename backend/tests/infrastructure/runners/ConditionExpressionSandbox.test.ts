import { describe, it, expect } from 'vitest';
import { evaluateConditionExpression } from '@/infrastructure/runners/ConditionExpressionSandbox.js';
import { RunnerError } from '@/model/runner/RunnerError.js';

describe('evaluateConditionExpression', () => {
  const base = {
    job: { task: 'fix bug', status: 'Running' },
    previousOutput: 'hello review-path',
  };

  it('returns true for truthy expression', () => {
    expect(evaluateConditionExpression('previousOutput.includes("review")', base)).toBe(true);
  });

  it('returns false for falsy expression', () => {
    expect(evaluateConditionExpression('false', base)).toBe(false);
  });

  it('rejects non-boolean result', () => {
    expect(() => evaluateConditionExpression('42', base)).toThrow(RunnerError);
  });

  it('rejects require', () => {
    expect(() => evaluateConditionExpression('require("fs")', base)).toThrow(RunnerError);
  });

  it('rejects slow expressions via timeout', () => {
    expect(() => evaluateConditionExpression('while(true){}', base)).toThrow(RunnerError);
  }, 10_000);
});
