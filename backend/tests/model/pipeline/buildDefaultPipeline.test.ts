import { describe, it, expect } from 'vitest';
import { buildDefaultPipeline } from '@/model/pipeline/buildDefaultPipeline.js';

describe('buildDefaultPipeline', () => {
  it('returns plan → humanGate → implement with canonical ids', () => {
    const pipeline = buildDefaultPipeline();
    expect(pipeline.nodes.map((n) => n.id)).toEqual(['plan', 'humanGate', 'implement']);
    expect(pipeline.nodes.map((n) => n.type)).toEqual(['plan', 'humanGate', 'implement']);
    expect(pipeline.edges).toEqual([
      ['plan', 'humanGate'],
      ['humanGate', 'implement'],
    ]);
  });
});
