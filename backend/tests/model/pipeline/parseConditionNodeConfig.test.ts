import { describe, it, expect } from 'vitest';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { parseConditionNodeConfig } from '@/model/pipeline/ConditionNodeConfig.js';

describe('parseConditionNodeConfig', () => {
  it('parses valid condition node', () => {
    const node = new PipelineNode('cond', 'condition', {
      expression: 'true',
      trueBranch: 'a',
      falseBranch: 'b',
    });
    const result = parseConditionNodeConfig(node);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.expression).toBe('true');
      expect(result.value.trueBranch).toBe('a');
      expect(result.value.falseBranch).toBe('b');
    }
  });

  it('errs when branches equal', () => {
    const node = new PipelineNode('cond', 'condition', {
      expression: 'true',
      trueBranch: 'same',
      falseBranch: 'same',
    });
    expect(parseConditionNodeConfig(node).ok).toBe(false);
  });

  it('errs when type is not condition', () => {
    expect(parseConditionNodeConfig(new PipelineNode('p', 'plan')).ok).toBe(false);
  });
});
