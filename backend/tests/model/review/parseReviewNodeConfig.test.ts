import { describe, it, expect } from 'vitest';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { parseReviewNodeConfig } from '@/model/review/parseReviewNodeConfig.js';

describe('parseReviewNodeConfig', () => {
  it('parses valid review node', () => {
    const node = new PipelineNode('review', 'review', { model: 'opus-4.7' });
    const result = parseReviewNodeConfig(node);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.model).toBe('opus-4.7');
  });

  it('errs when type is not review', () => {
    const node = new PipelineNode('plan', 'plan');
    expect(parseReviewNodeConfig(node).ok).toBe(false);
  });

  it('errs when model missing', () => {
    const node = new PipelineNode('review', 'review', {});
    expect(parseReviewNodeConfig(node).ok).toBe(false);
  });
});
