import { describe, it, expect } from 'vitest';
import { createPipelineExecutionContext } from '@/model/runner/PipelineExecutionContext.js';

describe('createPipelineExecutionContext', () => {
  it('starts with empty lastOutput and no chosen branch', () => {
    const ctx = createPipelineExecutionContext();
    expect(ctx.lastOutput).toBe('');
    expect(ctx.chosenTargetId).toBeUndefined();
  });
});
