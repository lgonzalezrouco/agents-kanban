import { DomainError } from '@/model/error/DomainError.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { parseConditionNodeConfig } from '@/model/pipeline/ConditionNodeConfig.js';

export function validateConditionNodes(
  nodes: readonly PipelineNode[],
  edges: readonly [string, string][],
): void {
  const outgoing = new Map<string, string[]>();
  for (const [from, to] of edges) {
    const list = outgoing.get(from) ?? [];
    list.push(to);
    outgoing.set(from, list);
  }

  for (const node of nodes) {
    if (node.type !== 'condition') continue;
    const configResult = parseConditionNodeConfig(node);
    if (!configResult.ok) throw configResult.error;
    const { trueBranch, falseBranch } = configResult.value;
    const outs = outgoing.get(node.id) ?? [];
    if (outs.length !== 2) {
      throw new DomainError(
        `Condition node "${node.id}" must have exactly two outgoing edges; got ${outs.length}`,
      );
    }
    const targets = new Set(outs);
    if (!targets.has(trueBranch) || !targets.has(falseBranch)) {
      throw new DomainError(
        `Condition node "${node.id}" outgoing edges must target trueBranch and falseBranch`,
      );
    }
    if (targets.size !== 2) {
      throw new DomainError(`Condition node "${node.id}" must have distinct branch targets`);
    }
  }
}
