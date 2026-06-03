import { DomainError } from '@/model/error/DomainError.js';
import { ValueObject } from '@/model/entity/ValueObject.js';
import { ExecutionPlan } from '@/model/pipeline/ExecutionPlan.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { isLockedNodeType, type NodeType } from '@/model/pipeline/NodeType.js';
import { validateConditionNodes } from '@/model/pipeline/validateConditionNodes.js';

export class Pipeline extends ValueObject<Pipeline> {
  private constructor(
    readonly nodes: readonly PipelineNode[],
    readonly edges: readonly [string, string][],
  ) {
    super();
  }

  static create(nodes: PipelineNode[], edges: [string, string][] = []): Pipeline {
    const pipeline = new Pipeline(nodes, edges);
    pipeline.validate();
    return pipeline;
  }

  private validate(): void {
    const ids = new Set(this.nodes.map((n) => n.id));
    if (this.nodes.length !== ids.size) {
      throw new DomainError('Pipeline contains duplicate node ids');
    }

    const types = this.nodes.map((n) => n.type);
    if (!types.includes('plan')) {
      throw new DomainError('Pipeline must contain a plan node');
    }
    if (!types.includes('implement')) {
      throw new DomainError('Pipeline must contain an implement node');
    }

    for (const [from, to] of this.edges) {
      if (!ids.has(from)) throw new DomainError(`Edge references unknown node id: "${from}"`);
      if (!ids.has(to)) throw new DomainError(`Edge references unknown node id: "${to}"`);
    }

    if (this.hasCycle()) {
      throw new DomainError('Pipeline contains a cycle');
    }

    validateConditionNodes(this.nodes, this.edges);
  }

  private hasCycle(): boolean {
    const adjacency = buildAdjacency(this.nodes, this.edges);
    return detectCycle(
      adjacency,
      this.nodes.map((n) => n.id),
    );
  }

  addNode(node: PipelineNode): Pipeline {
    return Pipeline.create([...this.nodes, node], [...this.edges]);
  }

  removeNode(nodeId: string): Pipeline {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!node) throw new DomainError(`Node "${nodeId}" not found`);
    if (isLockedNodeType(node.type)) {
      throw new DomainError(`Cannot remove locked node type: "${node.type}"`);
    }
    const newNodes = this.nodes.filter((n) => n.id !== nodeId);
    const newEdges = this.edges.filter(([from, to]) => from !== nodeId && to !== nodeId);
    return Pipeline.create(newNodes, newEdges);
  }

  addEdge(from: string, to: string): Pipeline {
    return Pipeline.create([...this.nodes], [...this.edges, [from, to]]);
  }

  executionPlan(): ExecutionPlan {
    return ExecutionPlan.fromTopologicalSort(this.nodes, this.edges);
  }

  hasNodeType(type: NodeType): boolean {
    return this.nodes.some((n) => n.type === type);
  }

  equals(other: Pipeline): boolean {
    if (this.nodes.length !== other.nodes.length) return false;
    if (this.edges.length !== other.edges.length) return false;
    return (
      this.nodes.every((n, i) => {
        const otherNode = other.nodes[i];
        return otherNode !== undefined && n.equals(otherNode);
      }) &&
      this.edges.every(([f, t], i) => {
        const otherEdge = other.edges[i];
        return otherEdge !== undefined && f === otherEdge[0] && t === otherEdge[1];
      })
    );
  }
}

function buildAdjacency(
  nodes: readonly PipelineNode[],
  edges: readonly [string, string][],
): Map<string, string[]> {
  const adjacency = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const [from, to] of edges) {
    const bucket = adjacency.get(from);
    if (bucket === undefined) throw new DomainError(`Edge references unknown node id: "${from}"`);
    bucket.push(to);
  }
  return adjacency;
}

type VisitState = 'unvisited' | 'visiting' | 'visited';

function detectCycle(adjacency: Map<string, string[]>, nodeIds: readonly string[]): boolean {
  const state = new Map<string, VisitState>(nodeIds.map((id) => [id, 'unvisited']));

  const visit = (id: string): boolean => {
    if (state.get(id) === 'visiting') return true;
    if (state.get(id) === 'visited') return false;
    state.set(id, 'visiting');
    for (const neighbor of adjacency.get(id) ?? []) {
      if (visit(neighbor)) return true;
    }
    state.set(id, 'visited');
    return false;
  };

  for (const id of nodeIds) {
    if (state.get(id) === 'unvisited' && visit(id)) return true;
  }
  return false;
}
