import { DomainError } from '@/model/error/DomainError.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';

type TopoGraph = {
  nodeMap: Map<string, PipelineNode>;
  inDegree: Map<string, number>;
  adjacency: Map<string, string[]>;
};

export class ExecutionPlan {
  private constructor(private readonly _order: readonly PipelineNode[]) {}

  static fromTopologicalSort(
    nodes: readonly PipelineNode[],
    edges: readonly [string, string][],
  ): ExecutionPlan {
    const graph = buildTopoGraph(nodes, edges);
    const sorted = kahnTopologicalSort(graph);
    if (sorted.length !== nodes.length) {
      throw new DomainError('Topological sort produced incomplete execution order');
    }
    return new ExecutionPlan(sorted);
  }

  order(): readonly PipelineNode[] {
    return this._order;
  }
}

function buildTopoGraph(
  nodes: readonly PipelineNode[],
  edges: readonly [string, string][],
): TopoGraph {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const inDegree = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const adjacency = new Map<string, string[]>(nodes.map((n) => [n.id, []]));

  for (const [from, to] of edges) {
    const bucket = adjacency.get(from);
    if (bucket === undefined) throw new DomainError(`Edge references unknown node id: "${from}"`);
    bucket.push(to);
    inDegree.set(to, (inDegree.get(to) ?? 0) + 1);
  }

  return { nodeMap, inDegree, adjacency };
}

function kahnTopologicalSort(graph: TopoGraph): PipelineNode[] {
  const { nodeMap, inDegree, adjacency } = graph;
  const queue: string[] = [];
  for (const [id, degree] of inDegree) {
    if (degree === 0) queue.push(id);
  }

  const sorted: PipelineNode[] = [];
  while (queue.length > 0) {
    const id = queue.shift();
    if (id === undefined) break;
    const node = nodeMap.get(id);
    if (node === undefined)
      throw new DomainError(`Topological sort encountered unknown node id: "${id}"`);
    sorted.push(node);
    for (const neighbor of adjacency.get(id) ?? []) {
      const newDegree = (inDegree.get(neighbor) ?? 0) - 1;
      inDegree.set(neighbor, newDegree);
      if (newDegree === 0) queue.push(neighbor);
    }
  }

  return sorted;
}
