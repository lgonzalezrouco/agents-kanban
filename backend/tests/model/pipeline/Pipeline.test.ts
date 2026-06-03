import { describe, expect, it } from 'vitest';
import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { buildDefaultPipeline } from '@/model/pipeline/buildDefaultPipeline.js';
import { DomainError } from '@/model/error/DomainError.js';

function planNode(id = 'plan-1'): PipelineNode {
  return new PipelineNode(id, 'plan');
}

function implementNode(id = 'impl-1'): PipelineNode {
  return new PipelineNode(id, 'implement');
}

function reviewNode(id = 'review-1'): PipelineNode {
  return new PipelineNode(id, 'review');
}

describe('Pipeline', () => {
  describe('construction', () => {
    it('creates a valid pipeline with plan + implement', () => {
      const p = Pipeline.create([planNode(), implementNode()], [['plan-1', 'impl-1']]);
      expect(p.nodes).toHaveLength(2);
    });

    it('throws if plan node is missing', () => {
      expect(() => Pipeline.create([implementNode()])).toThrow(DomainError);
    });

    it('throws if implement node is missing', () => {
      expect(() => Pipeline.create([planNode()])).toThrow(DomainError);
    });

    it('throws on cycle', () => {
      expect(() =>
        Pipeline.create(
          [planNode(), implementNode()],
          [
            ['plan-1', 'impl-1'],
            ['impl-1', 'plan-1'],
          ],
        ),
      ).toThrow(DomainError);
    });

    it('throws if an edge references an unknown node id', () => {
      expect(() => Pipeline.create([planNode(), implementNode()], [['plan-1', 'unknown']])).toThrow(
        DomainError,
      );
    });

    it('throws on duplicate node ids', () => {
      expect(() => Pipeline.create([planNode('plan-1'), implementNode('plan-1')])).toThrow(
        DomainError,
      );
    });
  });

  describe('addNode / removeNode', () => {
    it('addNode returns new pipeline with node appended', () => {
      const p = Pipeline.create([planNode(), implementNode()]);
      const p2 = p.addNode(reviewNode());
      expect(p2.nodes).toHaveLength(3);
      expect(p.nodes).toHaveLength(2);
    });

    it('removeNode removes an optional node', () => {
      const p = Pipeline.create([planNode(), implementNode(), reviewNode()]);
      const p2 = p.removeNode('review-1');
      expect(p2.nodes).toHaveLength(2);
    });

    it('removeNode throws for locked plan node', () => {
      const p = Pipeline.create([planNode(), implementNode()]);
      expect(() => p.removeNode('plan-1')).toThrow(DomainError);
    });

    it('removeNode throws for locked implement node', () => {
      const p = Pipeline.create([planNode(), implementNode()]);
      expect(() => p.removeNode('impl-1')).toThrow(DomainError);
    });

    it('removeNode also removes connected edges', () => {
      const p = Pipeline.create(
        [planNode(), implementNode(), reviewNode()],
        [
          ['plan-1', 'impl-1'],
          ['impl-1', 'review-1'],
        ],
      );
      const p2 = p.removeNode('review-1');
      expect(p2.edges).toHaveLength(1);
    });
  });

  describe('addEdge', () => {
    it('adds a valid edge', () => {
      const p = Pipeline.create([planNode(), implementNode()]);
      const p2 = p.addEdge('plan-1', 'impl-1');
      expect(p2.edges).toHaveLength(1);
    });

    it('throws on edge referencing unknown node', () => {
      const p = Pipeline.create([planNode(), implementNode()]);
      expect(() => p.addEdge('plan-1', 'ghost')).toThrow(DomainError);
    });

    it('throws if adding edge creates a cycle', () => {
      const p = Pipeline.create([planNode(), implementNode()], [['plan-1', 'impl-1']]);
      expect(() => p.addEdge('impl-1', 'plan-1')).toThrow(DomainError);
    });
  });

  describe('PipelineNode.equals()', () => {
    it('compares id, type, and config', () => {
      const a = new PipelineNode('n1', 'plan', { model: 'a' });
      const b = new PipelineNode('n1', 'plan', { model: 'a' });
      const c = new PipelineNode('n1', 'implement', { model: 'a' });
      expect(a.equals(b)).toBe(true);
      expect(a.equals(c)).toBe(false);
    });
  });

  describe('hasNodeType', () => {
    it('hasNodeType returns true when type present', () => {
      const pipeline = buildDefaultPipeline();
      expect(pipeline.hasNodeType('humanGate')).toBe(true);
      expect(pipeline.hasNodeType('review')).toBe(false);
    });
  });

  describe('executionPlan().order()', () => {
    it('returns topological order: plan before implement', () => {
      const p = Pipeline.create([planNode(), implementNode()], [['plan-1', 'impl-1']]);
      const order = p.executionPlan().order();
      const ids = order.map((n) => n.id);
      expect(ids.indexOf('plan-1')).toBeLessThan(ids.indexOf('impl-1'));
    });

    it('returns all nodes', () => {
      const p = Pipeline.create(
        [planNode(), implementNode(), reviewNode()],
        [
          ['plan-1', 'impl-1'],
          ['impl-1', 'review-1'],
        ],
      );
      expect(p.executionPlan().order()).toHaveLength(3);
    });
  });
});
